/* "Your month equals 20 steaks": a comparison people can share, shown with the calculator result. */
(function (root) {
  // kg of CO2e per unit, the same values as curiosity/data.js; the car follows the calculator's country.
  var THINGS = [
    { id: 'steaks', emoji: '🥩', kg: 0.2 * 99.48 },
    { id: 'drive', emoji: '🚗', kg: 0.21, byCountry: { BR: 0.165, US: 0.31, CA: 0.31 } },
    { id: 'fly', emoji: '✈️', kg: 750 * 0.126 }
  ];
  var strings = {
    en: { title: 'Your month has the same footprint as', steaks: '{n} beef steaks (200 g)', drive: '{n} km in a petrol car', fly: '{n} hours on a plane', another: 'Show another', share: 'Share', copied: 'Copied! Paste it anywhere.', text: 'My monthly carbon footprint is about {kg} kg of CO₂e. That equals {e} {thing}. What’s yours?' },
    pt: { title: 'O seu mês tem a mesma pegada que', steaks: '{n} bifes (200 g)', drive: '{n} km em um carro a gasolina', fly: '{n} horas de avião', another: 'Mostrar outro', share: 'Compartilhar', copied: 'Copiado! É só colar onde quiser.', text: 'Minha pegada de carbono mensal é de cerca de {kg} kg de CO₂e. Isso equivale a {e} {thing}. E a sua?' },
    es: { title: 'Tu mes tiene la misma huella que', steaks: '{n} bistecs (200 g)', drive: '{n} km en un coche de gasolina', fly: '{n} horas de avión', another: 'Mostrar otro', share: 'Compartir', copied: '¡Copiado! Pégalo donde quieras.', text: 'Mi huella de carbono mensual es de unos {kg} kg de CO₂e. Equivale a {e} {thing}. ¿Y la tuya?' },
    fr: { title: 'Votre mois a la même empreinte que', steaks: '{n} steaks de bœuf (200 g)', drive: '{n} km en voiture essence', fly: '{n} heures d’avion', another: 'En voir une autre', share: 'Partager', copied: 'Copié ! Collez-le où vous voulez.', text: 'Mon empreinte carbone mensuelle est d’environ {kg} kg de CO₂e. Cela équivaut à {e} {thing}. Et la vôtre ?' },
    de: { title: 'Dein Monat hat denselben Fußabdruck wie', steaks: '{n} Rindersteaks (200 g)', drive: '{n} km im Benziner', fly: '{n} Flugstunden', another: 'Anderen Vergleich zeigen', share: 'Teilen', copied: 'Kopiert! Einfach irgendwo einfügen.', text: 'Mein monatlicher CO₂-Fußabdruck liegt bei etwa {kg} kg CO₂e. Das entspricht {e} {thing}. Und deiner?' },
    it: { title: 'Il tuo mese ha la stessa impronta di', steaks: '{n} bistecche di manzo (200 g)', drive: '{n} km in un’auto a benzina', fly: '{n} ore di volo', another: 'Mostrane un altro', share: 'Condividi', copied: 'Copiato! Incollalo dove vuoi.', text: 'La mia impronta di carbonio mensile è di circa {kg} kg di CO₂e. Equivale a {e} {thing}. E la tua?' },
    ja: { title: 'あなたの1か月のフットプリントは、これと同じくらい', steaks: 'ビーフステーキ（200 g）{n}枚', drive: 'ガソリン車で{n} km', fly: '飛行機で{n}時間', another: '別の例を見る', share: 'シェア', copied: 'コピーしました。好きな場所に貼り付けてください。', text: '私の1か月のカーボンフットプリントは約{kg} kg CO₂e。{e} {thing}と同じくらいです。あなたは？' },
    ko: { title: '내 한 달 탄소발자국은 이만큼과 같아요', steaks: '소고기 스테이크(200 g) {n}장', drive: '휘발유차로 {n} km', fly: '비행기 {n}시간', another: '다른 비교 보기', share: '공유하기', copied: '복사했어요! 원하는 곳에 붙여 넣으세요.', text: '제 한 달 탄소발자국은 약 {kg} kg CO₂e예요. 비교하면 {e} {thing}. 여러분은요?' },
    zh: { title: '你一个月的碳足迹相当于', steaks: '{n} 块牛排（200 克）', drive: '开汽油车 {n} 公里', fly: '乘飞机 {n} 小时', another: '换一个', share: '分享', copied: '已复制，可以粘贴到任何地方。', text: '我每月的碳足迹约为 {kg} 千克 CO₂e，相当于{e} {thing}。你的呢？' },
    ru: { title: 'Ваш месяц оставляет такой же след, как', steaks: 'Говяжьи стейки (200 г): {n}', drive: '{n} км на бензиновой машине', fly: 'Часы в самолёте: {n}', another: 'Показать другое', share: 'Поделиться', copied: 'Скопировано! Вставьте куда угодно.', text: 'Мой углеродный след за месяц: около {kg} кг CO₂e. Для сравнения: {e} {thing}. А ваш?' },
    ar: { title: 'بصمتك في الشهر تساوي', steaks: 'شرائح لحم بقر (200 غ): {n}', drive: '{n} كم بسيارة بنزين', fly: 'ساعات في الطائرة: {n}', another: 'عرض مقارنة أخرى', share: 'مشاركة', copied: 'تم النسخ! الصقه أينما تشاء.', text: 'بصمتي الكربونية الشهرية نحو {kg} كغ من مكافئ CO₂. وهذا يساوي {e} {thing}. وماذا عنك؟' },
    sv: { title: 'Din månad har samma avtryck som', steaks: '{n} biffar (200 g)', drive: '{n} km i en bensinbil', fly: '{n} timmar på flygplan', another: 'Visa en annan', share: 'Dela', copied: 'Kopierat! Klistra in var du vill.', text: 'Mitt klimatavtryck per månad är cirka {kg} kg CO₂e. Det motsvarar {e} {thing}. Vad är ditt?' }
  };
  root.SHARE_RESULT_STRINGS = strings;
  if (typeof document === 'undefined') return;

  var index = 0;
  var last = '';

  function fill(text, values) {
    return text.replace(/\{(\w+)\}/g, function (_, key) { return values[key]; });
  }

  /* Called on every calculator update, so it only touches the page when something changed. */
  root.renderShareResult = function (kg, language, target, country) {
    var box = document.getElementById('share-result');
    if (!(kg > 0) || !target) {
      if (box) box.remove();
      last = '';
      return;
    }
    var lang = strings[language] ? language : 'en';
    var key = [kg, lang, index, country].join('|');
    if (box && box.nextElementSibling === target && key === last) return;
    last = key;

    var s = strings[lang];
    var thing = THINGS[index];
    var locale = lang === 'ar' ? 'ar-u-nu-latn' : lang === 'pt' ? 'pt-BR' : lang;
    var format = function (value) { return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value); };
    var amount = kg / ((thing.byCountry && thing.byCountry[country]) || thing.kg);
    var phrase = fill(s[thing.id], { n: format(amount < 10 ? amount : Number(amount.toPrecision(2))) });

    if (!box) {
      box = document.createElement('section');
      box.id = 'share-result';
      box.innerHTML = '<p class="share-title"></p><p class="share-phrase"></p><div class="share-actions">'
        + '<button type="button" class="button button-primary" data-share></button>'
        + '<button type="button" class="share-another" data-another></button></div>'
        + '<p class="share-status" role="status"></p>';
    }
    box.querySelector('.share-title').textContent = s.title;
    box.querySelector('.share-phrase').textContent = thing.emoji + ' ' + phrase;
    box.querySelector('.share-status').textContent = '';
    box.querySelector('[data-share]').textContent = s.share;
    box.querySelector('[data-another]').textContent = s.another;
    box.querySelector('[data-another]').onclick = function () {
      index = (index + 1) % THINGS.length;
      root.renderShareResult(kg, lang, target, country);
    };
    box.querySelector('[data-share]').onclick = function () {
      var text = fill(s.text, { kg: format(Math.round(kg)), e: thing.emoji, thing: phrase });
      var url = 'https://carbonpocket.app/carbonpocket-calculator/';
      var status = box.querySelector('.share-status');
      if (navigator.share) {
        navigator.share({ text: text, url: url }).catch(function () {});
        return;
      }
      navigator.clipboard.writeText(text + ' ' + url).then(function () {
        status.textContent = s.copied;
      }, function () {
        status.textContent = text + ' ' + url;
      });
    };
    if (box.nextElementSibling !== target) target.insertAdjacentElement('beforebegin', box);
  };
})(typeof window !== 'undefined' ? window : globalThis);
