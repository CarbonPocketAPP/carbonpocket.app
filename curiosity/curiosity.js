(function () {
  var DATA;
  var STRINGS = window.CURIOSITY_STRINGS;
  var UNITS = {
    ru: { km: 'км', kg: 'кг', m: 'м', min: 'мин' },
    ar: { km: 'كم', kg: 'كغ', m: 'م', min: 'دقيقة' },
    zh: { km: '公里', kg: '千克', m: '米', min: '分钟' }
  };
  var WORLD = 'GLOBAL';
  var lang = 'en';
  var country = null; // Stays null until the visitor picks one.
  var day = window.curiosityDay(new Date());
  var chosen = readAnswer();
  // The first pair changes with the country, so the selector visibly does something.
  var picked = ['shower', 'banana'];

  function $(id) { return document.getElementById(id); }
  function s() { return STRINGS[lang]; }
  function fill(text, values) {
    return text.replace(/\{(\w+)\}/g, function (_, key) { return values[key]; });
  }
  function number(value, options) {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang === 'pt' ? 'pt-BR' : lang, options).format(value);
  }
  // Two significant digits: these are estimates, so more would look too exact.
  function rough(value) { return number(Number(value.toPrecision(2)), { maximumFractionDigits: 3 }); }
  function unitName(unit) { return (UNITS[lang] && UNITS[lang][unit]) || unit; }
  function withUnit(value, unit) {
    if (!unit) return number(value);
    return unit === '%' ? number(value) + '%' : number(value) + ' ' + unitName(unit);
  }
  function node(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function button(className, text, onClick) {
    var el = node('button', className, text);
    el.type = 'button';
    el.addEventListener('click', onClick);
    return el;
  }
  function calculatorLink(className) {
    var link = node('a', className, s().calc);
    link.href = '/carbonpocket-calculator/';
    return link;
  }

  function compensationLine(itemId) {
    var item = DATA.items[itemId];
    var line = node('p', 'money');
    line.append(
      fill(s().compensates, { m: s().money }) + ' ',
      node('strong', '', rough(DATA.moneyKg / item.kg) + ' × ' + item.emoji + ' ' + s().i[itemId])
    );
    return line;
  }

  function countryName(code) {
    // The full name of Hong Kong is far longer than any other.
    var options = { type: 'region', style: code === 'HK' ? 'short' : 'long' };
    try { return new Intl.DisplayNames([lang], options).of(code) || code; } catch (e) { return code; }
  }
  function flag(code) {
    return String.fromCodePoint.apply(null, code.split('').map(function (letter) { return 0x1f1e6 + letter.charCodeAt(0) - 65; }));
  }

  // Source details are written the English way ("1,200 W", "0.19 kWh").
  function localNumbers(text) {
    return text.replace(/\d[\d.,]*\d/g, function (match) {
      return number(Number(match.replace(/,/g, '')), { maximumFractionDigits: 3 });
    });
  }
  function optionLabel(question, option) {
    if (question.kind === 'country') return flag(option) + ' ' + countryName(option);
    if (question.kind === 'food') return s().c[option];
    return withUnit(option, question.unit);
  }
  function optionValue(question, option) {
    var value = question.values[option];
    var shown = number(value, { maximumFractionDigits: value >= 10 ? 0 : 1 });
    return question.valueUnit === '%' ? shown + '%' : shown + ' ' + localNumbers(question.valueUnit);
  }
  function sourceLine(question) {
    var detail = question.source === 'source_food_car' ? number(DATA.petrol, { maximumFractionDigits: 3 })
      // Years are not amounts, so only our own estimates get local number formats.
      : question.source === 'estimate' ? localNumbers(question.detail) : question.detail;
    return fill(s()[question.source], { d: detail });
  }

  function readAnswer() {
    try {
      var saved = JSON.parse(localStorage.getItem('carbonpocket-daily'));
      return saved && saved.day === day ? saved.choice : null;
    } catch (e) { return null; }
  }
  function saveAnswer() {
    try { localStorage.setItem('carbonpocket-daily', JSON.stringify({ day: day, choice: chosen })); } catch (e) { /* Works without storage. */ }
  }

  // After the tap, keep the top of the card in view.
  function focusCard(el) {
    el.focus({ preventScroll: true });
    if ($('quiz').getBoundingClientRect().top < 0) $('quiz').scrollIntoView({ block: 'start' });
  }

  function renderDaily(moveFocus) {
    var card = $('quiz');
    var question = DATA.questions[day % DATA.questions.length];
    var text = s().q[question.id];
    // The position is kept, not the number: some numbers change with the country.
    var answered = chosen !== null && question.options[chosen] !== undefined;
    card.replaceChildren();
    card.className = 'quiz ' + (answered ? 'is-answer' : 'is-question');

    var emoji = node('p', 'quiz-emoji', question.emoji);
    emoji.setAttribute('aria-hidden', 'true');
    card.append(node('p', 'progress', s().daily_title), emoji, node('h2', '', text[0]));

    if (!answered) {
      card.append(node('p', 'guess', s().guess));
      var options = node('div', 'options');
      question.options.forEach(function (option, index) {
        options.append(button('option', optionLabel(question, option), function () {
          chosen = index;
          saveAnswer();
          renderDaily(true);
        }));
      });
      card.append(options);
      return;
    }

    var isRight = question.options[chosen] === question.answer;
    var result = node('div', 'result');
    result.append(
      node('p', isRight ? 'verdict is-right' : 'verdict', isRight ? s().right : s().wrong),
      node('p', 'big' + (question.kind ? ' is-name' : ''), optionLabel(question, question.answer))
    );
    if (question.kind) {
      var values = node('ul', 'values');
      question.options.forEach(function (option) {
        var row = node('li', option === question.answer ? 'is-right' : '');
        row.append(node('span', '', optionLabel(question, option)), node('span', '', optionValue(question, option)));
        values.append(row);
      });
      result.append(values);
    }
    result.append(node('p', 'fact', text[1]), node('p', 'source', sourceLine(question)));
    if (question.about) result.append(compensationLine(question.about), node('p', 'honest', s().honest));

    var status = node('p', 'status');
    status.setAttribute('role', 'status');
    var actions = node('div', 'actions');
    actions.append(
      button('button', s().share, function () { share(text[0], status); }),
      calculatorLink('text-link')
    );
    result.append(actions, status, node('p', 'tomorrow', s().daily_tomorrow));
    result.tabIndex = -1;
    card.append(result);
    if (moveFocus) focusCard(result);
  }

  function share(text, status) {
    var url = 'https://carbonpocket.app/curiosity/?lang=' + lang;
    if (navigator.share) {
      navigator.share({ text: text, url: url }).catch(function () {});
      return;
    }
    navigator.clipboard.writeText(text + ' ' + url).then(function () {
      status.textContent = s().copied;
    }, function () {
      status.textContent = text + ' ' + url;
    });
  }

  function renderCompare() {
    var box = $('compare-result');
    box.replaceChildren();
    if (picked.length === 1) {
      box.append(node('p', 'compare-line', DATA.items[picked[0]].emoji + ' ' + s().i[picked[0]]), node('p', 'guess', s().cmp_pick));
    } else {
      var pair = picked.slice().sort(function (a, b) { return DATA.items[b].kg - DATA.items[a].kg; });
      var big = DATA.items[pair[0]];
      var small = DATA.items[pair[1]];
      var ratio = big.kg / small.kg;
      var line = node('p', 'compare-line');
      if (ratio < 1.1) {
        line.textContent = s().cmp_same;
      } else {
        line.append(big.emoji + ' ' + s().i[pair[0]] + ' ≈ ', node('strong', '', rough(ratio) + ' ×'), ' ' + small.emoji + ' ' + s().i[pair[1]]);
      }
      box.append(line);
      pair.forEach(function (id) {
        var row = node('div', 'bar-row');
        var bar = node('span', 'bar');
        bar.style.width = Math.max(1, DATA.items[id].kg / big.kg * 100) + '%';
        var track = node('span', 'bar-track');
        track.append(bar);
        row.append(node('span', 'bar-name', s().i[id]), track, node('span', 'bar-kg', rough(DATA.items[id].kg) + ' ' + unitName('kg') + ' CO₂e'));
        box.append(row);
      });
      box.append(compensationLine(pair[0]), calculatorLink('text-link'));
    }
    document.querySelectorAll('[data-item]').forEach(function (el) {
      el.setAttribute('aria-pressed', String(picked.indexOf(el.dataset.item) !== -1));
    });
  }

  function renderItems() {
    var ITEMS = window.curiosityData(WORLD).items;
    var list = $('items');
    list.replaceChildren();
    ['food', 'move', 'home'].forEach(function (group) {
      list.append(node('h3', '', s()['group_' + group]));
      var grid = node('div', 'item-grid');
      Object.keys(ITEMS).forEach(function (id) {
        if (ITEMS[id].group !== group) return;
        var item = button('item', '', function () {
          if (picked.length === 2) picked = [id];
          else if (picked[0] !== id) picked = [picked[0], id];
          renderCompare();
        });
        item.dataset.item = id;
        var emoji = node('span', 'item-emoji', ITEMS[id].emoji);
        emoji.setAttribute('aria-hidden', 'true');
        item.append(emoji, node('span', '', s().i[id]));
        grid.append(item);
      });
      list.append(grid);
    });
  }

  function renderCountries() {
    var select = $('countrySelect');
    var list = window.curiosityCountries.map(function (code) { return { code: code, name: countryName(code) }; });
    list.sort(function (a, b) { return a.name.localeCompare(b.name, lang); });
    select.replaceChildren(new Option('🌍 ' + s().country_world, WORLD));
    list.forEach(function (item) { select.add(new Option(flag(item.code) + ' ' + item.name, item.code)); });
  }

  // Everything that depends on the country. Portuguese is written for Brazil, so it starts there.
  function renderNumbers() {
    var current = country || (lang === 'pt' ? 'BR' : WORLD);
    DATA = window.curiosityData(current);
    $('countrySelect').value = current;
    $('note').textContent = fill(s().note, { petrol: number(DATA.petrol, { maximumFractionDigits: 3 }) });
    renderDaily(false);
    renderCompare();
  }

  function setLanguage(next) {
    lang = STRINGS[next] ? next : 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = s().meta_title;
    document.querySelector('meta[name="description"]').setAttribute('content', s().meta_desc);
    $('langSelect').value = lang;
    $('langSelect').setAttribute('aria-label', s().language);
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = s()[el.dataset.t]; });
    try { localStorage.setItem('carbonpocket-lang', lang); } catch (e) { /* Works without storage. */ }
    renderCountries();
    renderItems();
    renderNumbers();
  }

  // A page left open overnight moves on to the new question.
  function checkDay() {
    var today = window.curiosityDay(new Date());
    if (today === day) return;
    day = today;
    chosen = readAnswer();
    renderDaily(false);
  }

  var initial = new URLSearchParams(location.search).get('lang');
  if (!STRINGS[initial]) {
    try { initial = localStorage.getItem('carbonpocket-lang'); } catch (e) { initial = 'en'; }
  }
  try {
    var saved = localStorage.getItem('carbonpocket-country');
    if (saved === WORLD || window.curiosityCountries.indexOf(saved) !== -1) country = saved;
  } catch (e) { /* Works without storage. */ }
  $('countrySelect').addEventListener('change', function () {
    country = this.value;
    try { localStorage.setItem('carbonpocket-country', country); } catch (e) { /* Works without storage. */ }
    renderNumbers();
  });
  document.addEventListener('visibilitychange', checkDay);
  setInterval(checkDay, 60000);
  $('langSelect').addEventListener('change', function () { setLanguage(this.value); });
  setLanguage(initial);
})();
