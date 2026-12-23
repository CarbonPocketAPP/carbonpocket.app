/*
 * Footprints behind the curiosity page, in kg of CO2e, for the chosen country.
 * Every figure comes from the December 2026 factor check: food is Poore & Nemecek (2018) world
 * averages, travel is UK Government 2026 (flights include high-altitude warming) with national
 * petrol car and train figures, electricity is the calculator's figure for each country.
 * The daily questions, their order and their figures match the app (lib/dailyQuestion.ts there),
 * so both show the same question on the same day.
 */
(function (root) {
  // kg per kWh, the same values as the calculator (tests/curiosity.test.js compares them).
  var WORLD = 'GLOBAL';
  var GRID = {
    GLOBAL: 0.4583,
    DZ: 0.5001, AR: 0.2575, AU: 0.5834, AT: 0.0999, BS: 0.6533, BH: 0.9022, BD: 0.6961, BB: 0.5946,
    BE: 0.1414, BZ: 0.1702, BO: 0.4813, BR: 0.0658, BG: 0.3236, KH: 0.4989, CA: 0.119, CL: 0.221,
    CN: 0.5892, CO: 0.2104, CR: 0.0242, HR: 0.1483, CU: 0.6428, CZ: 0.3903, DK: 0.062, DO: 0.5375,
    EC: 0.159, EG: 0.4, SV: 0.1393, EE: 0.4539, FI: 0.0415, FR: 0.0413, DE: 0.3313, GR: 0.2947,
    GT: 0.3015, GY: 0.6449, HT: 0.5349, HN: 0.3221, HK: 0.6755, HU: 0.1529, IN: 0.7473, ID: 0.7528,
    IR: 0.6595, IQ: 0.6831, IE: 0.2413, IL: 0.3976, IT: 0.2574, JM: 0.563, JP: 0.4482, JO: 0.5298,
    KZ: 0.6061, KW: 0.6353, LB: 0.3895, LT: 0.0679, MY: 0.6154, MX: 0.4205, MN: 0.8163, MM: 0.503,
    NP: 0.0243, NL: 0.2333, NZ: 0.0899, NI: 0.3009, NG: 0.4035, NO: 0.0055, OM: 0.5445, PK: 0.3466,
    PA: 0.2212, PY: 0.0247, PE: 0.2213, PH: 0.7702, PL: 0.5438, PT: 0.1279, PR: 0.6086, QA: 0.4606,
    RO: 0.2253, RU: 0.4497, SA: 0.5967, RS: 0.6693, SG: 0.3776, SK: 0.0972, ZA: 0.8726, KR: 0.4557,
    ES: 0.1327, LK: 0.3293, SR: 0.3218, SE: 0.0099, CH: 0.0213, TW: 0.5541, TH: 0.4324, TT: 0.6817,
    TR: 0.4142, UA: 0.2505, AE: 0.3582, GB: 0.175, US: 0.3308, UY: 0.0804, VE: 0.0859, VN: 0.5584
  };
  var PETROL_KM = { BR: 0.165, US: 0.31, CA: 0.31 };
  var TRAIN_KM = { US: 0.07, CA: 0.07 };
  var EV_KWH_KM = 0.21;
  var UK_TRAIN_KM = 0.031;
  var FLIGHT_KM = 0.126;
  var STREAMING_HOUR = 0.036;
  var SHOWER_KWH = 2.1;
  var FOOD = {
    beef: 99.48, chocolate: 46.65, coffee: 28.53, cheese: 23.88, pork: 12.31, chicken: 9.87, egg: 4.67,
    rice: 4.45, tofu: 3.16, cow_milk: 3.15, peas: 0.98, oat_milk: 0.9, banana: 0.86, almond_milk: 0.7
  };
  var PER_1000_KCAL = { rice: 1.21, potatoes: 0.63, bread: 0.59 };
  // Average monthly footprint (kg) and renewable share (%), as in the calculator.
  var AVERAGE = { US: 1480, QA: 3310, AU: 1410 };
  var RENEWABLE = { CR: 100, DE: 59, DK: 91 };

  // Two significant digits, so an estimate does not look exact.
  function rough(value) {
    var step = Math.pow(10, Math.max(Math.floor(Math.log10(value)) - 1, 0));
    return Math.round(value / step) * step;
  }

  root.curiosityCountries = Object.keys(GRID).filter(function (code) { return code !== WORLD; });

  root.curiosityData = function (country) {
    var code = GRID[country] ? country : WORLD;
    var grid = GRID[code];
    var petrol = PETROL_KM[code] || 0.21;
    var train = TRAIN_KM[code] || UK_TRAIN_KM;

    var items = {
      banana:    { emoji: '🍌', group: 'food', kg: 0.12 * FOOD.banana },
      espresso:  { emoji: '☕', group: 'food', kg: 0.007 * FOOD.coffee },
      egg:       { emoji: '🥚', group: 'food', kg: 0.06 * FOOD.egg },
      tofu:      { emoji: '🌱', group: 'food', kg: 0.113 * FOOD.tofu },
      rice:      { emoji: '🍚', group: 'food', kg: 0.075 * FOOD.rice },
      milk:      { emoji: '🥛', group: 'food', kg: 0.25 * FOOD.cow_milk },
      chicken:   { emoji: '🍗', group: 'food', kg: 0.2 * FOOD.chicken },
      cheese:    { emoji: '🧀', group: 'food', kg: 0.1 * FOOD.cheese },
      pork:      { emoji: '🥓', group: 'food', kg: 0.2 * FOOD.pork },
      chocolate: { emoji: '🍫', group: 'food', kg: 0.1 * FOOD.chocolate },
      burger:    { emoji: '🍔', group: 'food', kg: 0.113 * FOOD.beef },
      steak:     { emoji: '🥩', group: 'food', kg: 0.2 * FOOD.beef },
      ev:        { emoji: '🔌', group: 'move', kg: 10 * EV_KWH_KM * grid },
      bus:       { emoji: '🚌', group: 'move', kg: 10 * 0.104 },
      train:     { emoji: '🚆', group: 'move', kg: 10 * train },
      car:       { emoji: '🚗', group: 'move', kg: 10 * petrol },
      plane:     { emoji: '✈️', group: 'move', kg: 750 * FLIGHT_KM },
      streaming: { emoji: '🍿', group: 'home', kg: STREAMING_HOUR },
      shower:    { emoji: '🚿', group: 'home', kg: SHOWER_KWH * grid },
      tshirt:    { emoji: '👕', group: 'home', kg: 5 },
      jeans:     { emoji: '👖', group: 'home', kg: 33 },
      phone:     { emoji: '📱', group: 'home', kg: 60 }
    };

    function kmByCar(kg) { return rough(kg / petrol); }
    // Options run from smallest to largest. `about` is the item in the "what the money compensates" line.
    function number(id, emoji, answer, wrong, source, more) {
      return Object.assign({
        id: id, emoji: emoji, source: source, answer: answer,
        options: [answer].concat(wrong).sort(function (a, b) { return a - b; })
      }, more);
    }
    // `values` holds the figure behind each option; the answer is the highest or the lowest.
    function choice(id, emoji, kind, pick, values, unit, source, more) {
      var options = Object.keys(values);
      var answer = options.reduce(function (best, option) {
        return (pick === 'highest' ? values[option] > values[best] : values[option] < values[best]) ? option : best;
      });
      return Object.assign({
        id: id, emoji: emoji, source: source, answer: answer, options: options, kind: kind, values: values, valueUnit: unit
      }, more);
    }
    function pickFood(names) {
      return names.reduce(function (found, name) { found[name] = FOOD[name]; return found; }, {});
    }

    // Kept in an order that mixes topics from one day to the next.
    var questions = [
      number('steak', '🥩🍌', rough(items.steak.kg / items.banana.kg), [20, 900], 'source_food', { about: 'steak' }),
      number('shower_tv', '🚿📺', 20, [2, 8], 'estimate', { detail: '🚿 2.1 kWh, 📺 100 W', about: 'shower' }),
      choice('clean_power', '⚡🌍', 'country', 'lowest', { JP: Math.round(GRID.JP * 1000), BR: Math.round(GRID.BR * 1000), DE: Math.round(GRID.DE * 1000) }, 'g CO₂e/kWh', 'source', { detail: 'IEA (2025)' }),
      number('phone_charging', '📱🔌', 18, [50, 80], 'source', { unit: '%', detail: 'Apple, iPhone 16 (2024)', about: 'phone' }),
      number('burger_drive', '🍔🚗', Math.round(kmByCar(items.burger.kg) / 10) * 10, [5, 300], 'source_food_car', { about: 'burger' }),
      number('tote_bag', '👜🛒', 131, [10, 50], 'source', { detail: 'UK Environment Agency (2011)' }),
      choice('meat_cheese', '🧀🍗', 'food', 'highest', pickFood(['chicken', 'cheese', 'pork']), 'kg CO₂e/kg', 'source_food', { about: 'cheese' }),
      number('ac_fan', '❄️🌀', 900 / 60, [5, 40], 'estimate', { detail: '❄️ 900 W, 🌀 60 W' }),
      number('food_transport', '🚚🥕', 6, [30, 60], 'source_food', { unit: '%' }),
      number('flight_streaming', '✈️🍿', rough(items.plane.kg / STREAMING_HOUR / 24), [5, 30], 'source', { detail: 'UK Government (2026), IEA (2020)', about: 'plane' }),
      number('kettle', '🫖📱', 10, [40, 90], 'estimate', { detail: '🫖 0.19 kWh (1.7 L), 📱 0.019 kWh' }),
      choice('renewables', '🌋💨', 'country', 'highest', RENEWABLE, '%', 'source', { detail: 'Ember (2025)' }),
      number('burger_tofu', '🍔🌱', Math.round(FOOD.beef / FOOD.tofu / 10) * 10, [3, 100], 'source_food', { about: 'tofu' }),
      number('dryer_laptop', '🧺💻', 3500 / 50, [7, 25], 'estimate', { detail: '🧺 3.5 kWh, 💻 50 W' }),
      number('coffee_year', '☕🚗', kmByCar(0.015 * 365 * FOOD.coffee), [3000, 9000], 'source_food_car', { about: 'espresso' }),
      number('light_bulb', '💡✨', Math.round(60 / 8.5), [2, 25], 'estimate', { detail: '60 W, LED 8.5 W' }),
      choice('milk', '🥛🌾', 'food', 'lowest', pickFood(['oat_milk', 'cow_milk', 'almond_milk']), 'kg CO₂e/L', 'source_food', { about: 'milk' }),
      number('plane_train', '✈️🚆', Math.round(0.229 / UK_TRAIN_KM), [2, 20], 'source', { detail: 'UK Government (2026)', about: 'plane' }),
      number('tea_ai', '🍵🤖', Math.round(28 / 0.24 / 100) * 100, [1, 10], 'estimate', { detail: '🍵 28 Wh, 🤖 0.24 Wh (Google Gemini)' }),
      number('streaming_drive', '🍿🚗', rough(STREAMING_HOUR / petrol * 1000), [2000, 9000], 'source', { unit: 'm', detail: 'IEA (2020), 36 g CO₂/h', about: 'streaming' }),
      number('peas_beef', '🫛🥩', rough(FOOD.beef / FOOD.peas), [10, 30], 'source_food', { unit: 'kg', about: 'steak' }),
      choice('shower_country', '🚿🌍', 'country', 'highest', { FR: GRID.FR * SHOWER_KWH, JP: GRID.JP * SHOWER_KWH, ZA: GRID.ZA * SHOWER_KWH }, 'kg CO₂e', 'source', { detail: 'IEA (2025), 🚿 2.1 kWh', about: 'shower' }),
      number('oven', '🍕⏲️', 1500 / (1200 * 5 / 60), [5, 50], 'estimate', { detail: '1.5 kWh, 1,200 W × 5 min' }),
      number('milk_drive', '🥛🚗', kmByCar(0.2 * 365 * FOOD.cow_milk), [50, 200], 'source_food_car', { about: 'milk' }),
      number('bath', '🛁🚿', Math.round(150 / 9), [35, 60], 'estimate', { unit: 'min', detail: '🛁 150 L, 🚿 9 L/min', about: 'shower' }),
      choice('rice', '🍚🥔', 'food', 'highest', { bread: PER_1000_KCAL.bread, potatoes: PER_1000_KCAL.potatoes, rice: PER_1000_KCAL.rice }, 'kg CO₂e/1,000 kcal', 'source_food', { about: 'rice' }),
      number('hair_dryer', '💇💡', rough(1800 / 6 / 8.5), [2, 10], 'estimate', { detail: '💇 1,800 W, LED 8.5 W' }),
      number('chocolate', '🍫🚗', kmByCar(items.chocolate.kg), [2, 150], 'source_food_car', { about: 'chocolate' }),
      choice('average_person', '👤🌍', 'country', 'highest', AVERAGE, 'kg CO₂e', 'source', { detail: 'Our World in Data (2023)' }),
      number('dryer_ev', '🧺🔋', Math.round(3.5 / EV_KWH_KM), [60, 150], 'estimate', { unit: 'km', detail: '🧺 3.5 kWh, 🚗 0.21 kWh/km', about: 'ev' })
    ];

    // R$ 0.11 per kg, so R$ 11 (about US$ 2 at the site's reference rate) compensates about 100 kg.
    return { items: items, questions: questions, moneyKg: 100, petrol: petrol };
  };

  /* Number of the visitor's local calendar day; changes at their midnight. */
  root.curiosityDay = function (now) {
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  };
})(typeof window !== 'undefined' ? window : globalThis);
