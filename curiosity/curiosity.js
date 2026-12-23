(function () {
  var DATA;
  var STRINGS = window.CURIOSITY_STRINGS;
  var KM = { ru: 'км', ar: 'كم', zh: '公里' };
  var KG = { ru: 'кг', ar: 'كغ', zh: '千克' };
  var lang = 'en';
  var step = 0;
  var score = 0;
  var chosen = null;
  var picked = ['steak', 'banana'];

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
  function withUnit(value, unit) {
    return number(value) + (unit === 'km' ? ' ' + (KM[lang] || 'km') : '');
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

  // After a tap, keep the top of the card in view: the next step can be shorter than the last one.
  function focusCard(el) {
    el.focus({ preventScroll: true });
    if ($('quiz').getBoundingClientRect().top < 0) $('quiz').scrollIntoView({ block: 'start' });
  }

  function renderQuiz(moveFocus) {
    var card = $('quiz');
    card.replaceChildren();
    if (step >= DATA.questions.length) { renderScore(card, moveFocus); return; }

    var question = DATA.questions[step];
    var text = s().q[question.id];
    var answered = chosen !== null;
    card.className = 'quiz ' + (answered ? 'is-answer' : 'is-question');

    card.append(
      node('p', 'progress', fill(s().progress, { n: number(step + 1), t: number(DATA.questions.length) })),
      node('p', 'quiz-emoji', question.emoji)
    );
    card.querySelector('.quiz-emoji').setAttribute('aria-hidden', 'true');
    var heading = node('h2', '', text[0]);
    heading.tabIndex = -1;
    card.append(heading);

    if (!answered) {
      card.append(node('p', 'guess', s().guess));
      var options = node('div', 'options');
      (question.options || question.choices).forEach(function (option) {
        var label = question.choices
          ? DATA.items[option].emoji + ' ' + s().c[option]
          : withUnit(option, question.unit);
        options.append(button('option', label, function () {
          chosen = option;
          if (option === question.answer) score += 1;
          renderQuiz(true);
        }));
      });
      card.append(options);
      if (moveFocus) focusCard(heading);
      return;
    }

    var result = node('div', 'result');
    var isRight = chosen === question.answer;
    result.append(
      node('p', isRight ? 'verdict is-right' : 'verdict', isRight ? s().right : s().wrong),
      node('p', 'big', question.choices
        ? s().c[question.answer]
        : fill(s().about_n, { n: withUnit(question.answer, question.unit) })),
      node('p', 'fact', text[1])
    );
    if (question.about) result.append(compensationLine(question.about));
    result.append(node('p', 'honest', s().honest));
    var actions = node('div', 'actions');
    var last = step === DATA.questions.length - 1;
    var next = button('button', last ? s().finish : s().next, function () {
      step += 1;
      chosen = null;
      renderQuiz(true);
    });
    actions.append(next, calculatorLink('text-link'));
    result.append(actions);
    result.tabIndex = -1;
    card.append(result);
    if (moveFocus) focusCard(result);
  }

  function renderScore(card, moveFocus) {
    var total = DATA.questions.length;
    var values = { n: number(score), t: number(total) };
    card.className = 'quiz is-answer';
    var heading = node('h2', 'big', fill(s().score, values));
    heading.tabIndex = -1;
    var status = node('p', 'status');
    status.setAttribute('role', 'status');
    var actions = node('div', 'actions');
    actions.append(
      button('button', s().share, function () { share(fill(s().share_text, values), status); }),
      button('button button-quiet', s().again, function () {
        step = 0; score = 0; chosen = null;
        renderQuiz(true);
      }),
      calculatorLink('text-link')
    );
    card.append(heading, node('p', 'fact', score >= total * 0.75 ? s().score_high : s().score_low), actions, status);
    if (moveFocus) focusCard(heading);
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
        row.append(node('span', 'bar-name', s().i[id]), track, node('span', 'bar-kg', rough(DATA.items[id].kg) + ' ' + (KG[lang] || 'kg') + ' CO₂e'));
        box.append(row);
      });
      box.append(compensationLine(pair[0]), calculatorLink('text-link'));
    }
    document.querySelectorAll('[data-item]').forEach(function (el) {
      el.setAttribute('aria-pressed', String(picked.indexOf(el.dataset.item) !== -1));
    });
  }

  function renderItems() {
    var list = $('items');
    list.replaceChildren();
    ['food', 'move', 'home'].forEach(function (group) {
      list.append(node('h3', '', s()['group_' + group]));
      var grid = node('div', 'item-grid');
      Object.keys(DATA.items).forEach(function (id) {
        if (DATA.items[id].group !== group) return;
        var item = button('item', '', function () {
          if (picked.length === 2) picked = [id];
          else if (picked[0] !== id) picked = [picked[0], id];
          renderCompare();
        });
        item.dataset.item = id;
        var emoji = node('span', 'item-emoji', DATA.items[id].emoji);
        emoji.setAttribute('aria-hidden', 'true');
        item.append(emoji, node('span', '', s().i[id]));
        grid.append(item);
      });
      list.append(grid);
    });
  }

  function setLanguage(next) {
    lang = STRINGS[next] ? next : 'en';
    DATA = window.curiosityData(lang);
    chosen = null;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = s().meta_title;
    document.querySelector('meta[name="description"]').setAttribute('content', s().meta_desc);
    $('langSelect').value = lang;
    $('langSelect').setAttribute('aria-label', s().language);
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = s()[el.dataset.t]; });
    try { localStorage.setItem('carbonpocket-lang', lang); } catch (e) { /* Works without storage. */ }
    renderQuiz(false);
    renderItems();
    renderCompare();
  }

  var initial = new URLSearchParams(location.search).get('lang');
  if (!STRINGS[initial]) {
    try { initial = localStorage.getItem('carbonpocket-lang'); } catch (e) { initial = 'en'; }
  }
  $('langSelect').addEventListener('change', function () { setLanguage(this.value); });
  setLanguage(initial);
})();
