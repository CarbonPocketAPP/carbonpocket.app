/*
 * Footprints behind the curiosity page, in kg of CO2e.
 * Every figure comes from the December 2026 factor check: food is Poore & Nemecek (2018) world
 * averages, travel is UK Government 2026 (flights include high-altitude warming), electricity is
 * the calculator's world average. Portuguese is written for Brazil, so it uses the calculator's
 * Brazilian petrol car, as the app and the Shorts do. tests/curiosity.test.js checks the quiz answers against them.
 */
(function (root) {
  var GRID = 0.4583; // kg per kWh, world average (same as "Other / Global average" in the calculator)

  root.curiosityData = function (language) {
    var brazil = language === 'pt';
    var PETROL_KM = brazil ? 0.165 : 0.21;

    var items = {
      banana:    { emoji: '🍌', group: 'food', kg: 0.12 * 0.86 },
      espresso:  { emoji: '☕', group: 'food', kg: 0.007 * 28.53 },
      egg:       { emoji: '🥚', group: 'food', kg: 0.06 * 4.67 },
      tofu:      { emoji: '🌱', group: 'food', kg: 0.113 * 3.16 },
      rice:      { emoji: '🍚', group: 'food', kg: 0.075 * 4.45 },
      milk:      { emoji: '🥛', group: 'food', kg: 0.25 * 3.15 },
      chicken:   { emoji: '🍗', group: 'food', kg: 0.2 * 9.87 },
      cheese:    { emoji: '🧀', group: 'food', kg: 0.1 * 23.88 },
      pork:      { emoji: '🥓', group: 'food', kg: 0.2 * 12.31 },
      chocolate: { emoji: '🍫', group: 'food', kg: 0.1 * 46.65 },
      burger:    { emoji: '🍔', group: 'food', kg: 0.113 * 99.48 },
      steak:     { emoji: '🥩', group: 'food', kg: 0.2 * 99.48 },
      ev:        { emoji: '🔌', group: 'move', kg: 10 * 0.21 * GRID },
      bus:       { emoji: '🚌', group: 'move', kg: 10 * 0.104 },
      train:     { emoji: '🚆', group: 'move', kg: 10 * 0.031 },
      car:       { emoji: '🚗', group: 'move', kg: 10 * PETROL_KM },
      plane:     { emoji: '✈️', group: 'move', kg: 750 * 0.126 },
      streaming: { emoji: '🍿', group: 'home', kg: 0.036 },
      shower:    { emoji: '🚿', group: 'home', kg: 2.1 * GRID },
      tshirt:    { emoji: '👕', group: 'home', kg: 5 },
      jeans:     { emoji: '👖', group: 'home', kg: 33 },
      phone:     { emoji: '📱', group: 'home', kg: 60 }
    };

    // answer = the rounded number shown; exact = the same number straight from the factors.
    // about = the item used in the "what the money compensates" line.
    var questions = [
      { id: 'steak_banana', emoji: '🥩🍌', options: [20, 190, 900], answer: 190, exact: items.steak.kg / items.banana.kg, about: 'steak' },
      { id: 'burger_km', emoji: '🍔🚗', unit: 'km', options: [5, brazil ? 70 : 50, 200], answer: brazil ? 70 : 50, exact: items.burger.kg / PETROL_KM, about: 'burger' },
      { id: 'plane_streaming', emoji: '✈️🍿', options: [1, 10, 110], answer: 110, exact: items.plane.kg / items.streaming.kg / 24, about: 'plane' },
      { id: 'burger_tofu', emoji: '🍔🌱', options: [5, 30, 100], answer: 30, exact: items.burger.kg / items.tofu.kg, about: 'tofu' },
      { id: 'which_food', emoji: '🍗🥓🧀', choices: ['chicken', 'pork', 'cheese'], answer: 'cheese', about: 'cheese' },
      { id: 'phone_km', emoji: '📱🚗', unit: 'km', options: [30, brazil ? 360 : 290, 2000], answer: brazil ? 360 : 290, exact: items.phone.kg / PETROL_KM, about: 'phone' },
      { id: 'car_train', emoji: '🚗🚆', unit: 'km', options: [150, brazil ? 530 : 680, 3000], answer: brazil ? 530 : 680, exact: 100 * PETROL_KM / 0.031, about: 'train' },
      { id: 'money_steak', emoji: '💵🥩', options: [5, 50, 500], answer: 5, exact: 100 / items.steak.kg }
    ];

    // R$ 0.11 per kg, so R$ 11 (about US$ 2 at the site's reference rate) compensates about 100 kg.
    return { items: items, questions: questions, moneyKg: 100 };
  };
})(typeof window !== 'undefined' ? window : globalThis);
