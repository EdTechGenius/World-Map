// The words and the choices a teacher may want to change.
const CONTINENTS = {
  af: { name: 'Africa', colour: '#e3ab3f', at: [20, 6], frame: [-26, -36, 59, 38], size: '2nd largest', where: 'south of Europe', clue: 'Africa is south of Europe. The Equator runs through the middle of it.', why: 'It has 54 countries, more than any other continent.' },
  an: { name: 'Antarctica', colour: '#faf3e1', at: [60, -79], frame: [-150, -88, 172, -58], size: '5th largest', where: 'around the South Pole', clue: 'Antarctica is around the South Pole, at the bottom of this map.', why: 'It is the coldest continent. It has no countries, but scientists go there to work.' },
  as: { name: 'Asia', colour: '#d9694f', at: [92, 46], frame: [30, -10, 148, 62], size: 'Largest', where: 'east of Europe', clue: 'Asia is the largest continent. It is east of Europe.', why: 'It is the largest continent, and more people live there than in all the others put together.' },
  eu: { name: 'Europe', colour: '#a586b5', at: [20, 50], frame: [-24, 35, 44, 71], size: '6th largest', where: 'north of Africa', clue: 'Europe is north of Africa, and is joined to Asia.', why: 'Only Oceania is smaller, but Europe has more than 40 countries.' },
  na: { name: 'North America', colour: '#86a65c', at: [-102, 46], frame: [-130, 8, -58, 72], size: '3rd largest', where: 'north of South America', clue: 'North America is north of South America. Canada and Mexico are part of it.', why: 'It stretches from the icy Arctic to the warm rainforests of Panama.' },
  oc: { name: 'Oceania', colour: '#e58b3c', at: [134, -25], frame: [112, -47, 189, 12], size: 'Smallest', where: 'south-east of Asia', clue: 'Oceania includes Australia, New Zealand and many islands in the Pacific Ocean.', why: 'It is the smallest continent. Most of its land is Australia.' },
  sa: { name: 'South America', colour: '#dd949c', at: [-59, -12], frame: [-82, -56, -34, 13], size: '4th largest', where: 'south of North America', clue: 'South America is joined to North America by a narrow strip of land.', why: 'Most of the Amazon, the largest rainforest in the world, is there.' },
};
const OCEANS = {
  Pacific: { name: 'Pacific Ocean', at: [[-135, 2], [170, 14]], size: 'Largest', clue: 'The Pacific Ocean is between Asia and the Americas. This map shows part of it on each side.', why: 'It is the largest and deepest ocean. It covers more of the Earth than all the land put together.' },
  Atlantic: { name: 'Atlantic Ocean', at: [[-38, 27]], size: '2nd largest', clue: 'The Atlantic Ocean has the Americas on one side, and Europe and Africa on the other.', why: 'It is the second largest ocean, and separates the Americas from Europe and Africa.' },
  Indian: { name: 'Indian Ocean', at: [[78, -28]], size: '3rd largest', clue: 'The Indian Ocean is between Africa and Australia, south of Asia.', why: 'It is the third largest ocean, and the warmest one.' },
  Southern: { name: 'Southern Ocean', at: [[-20, -61.5]], size: '4th largest', clue: 'The Southern Ocean goes all the way around Antarctica.', why: 'It goes all the way around Antarctica, so its water is very cold.' },
  Arctic: { name: 'Arctic Ocean', at: [[-5, 81]], size: 'Smallest', clue: 'The Arctic Ocean is around the North Pole, at the top of this map.', why: 'It is the smallest and shallowest ocean. Part of it is frozen all year.' },
};
// The countries for years 3 and 4. Years 5 and 6 use every country.
const FIRST = 'EGY KEN NGA ZAF MAR GHA ETH TZA MDG DZA UGA CHN IND JPN SAU TUR THA IDN PAK VNM KOR NPL PHL LBN CYP GBR FRA DEU ESP ITA GRC IRL POL SWE NOR PRT NLD CHE UKR ISL RUS USA CAN MEX CUB JAM CRI PAN DOM BRA ARG CHL PER COL VEN ECU BOL URY AUS NZL PNG FJI WSM SLB'.split(' ');
// Never asked as a question for years 5 and 6 with only a flag, because another flag looks almost the same
const TWINS = 'TCD ROU IDN MCO'.split(' ');
// Shown on the map, but never asked in the game, because people disagree about their borders or name
const NOT_ASKED = 'ISR PSE ESH TWN UNK'.split(' ');
const YES = ['Yes, this is X.', 'That is right, you found X.', 'X it is.', 'Good map reading. This is X.', 'You followed the label to X.'];
const NO = ['That is X.', 'This one is X.', 'You tapped X.', 'You have landed in X.'];
// Where some capitals are, checked by hand because a country's shape can mislead the sum that works it out. Empty means say nothing.
const CAPITAL_IS = { IND: 'north', TGO: 'south', HTI: 'south', MOZ: 'south', MRT: 'west', GEO: 'east', CAN: 'south-east', NOR: 'south', TWN: 'north', CHN: 'north-east', PER: 'west', LBN: 'west', CHL: '', IDN: '', ESP: 'middle', BLR: 'middle', BEL: 'middle', NGA: 'middle' };
