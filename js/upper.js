// The words for years 4 to 6. The figures are in data/upper.json, made by tools/build-upper.py from the sources named here.
// bands: [label, the smallest value that belongs in it]. ramp: light means less, dark means more.
const THEMES = {
  income: { name: 'Income', slug: 'income', ask: 'What is the average income per person?', one: 'Average income per person',
    bands: [['Under $1,500', 0, 0], ['$1,500 to $4,500', 1500, 1300], ['$4,500 to $11,000', 4500, 4000], ['$11,000 to $40,000', 11000, 10000], ['Over $40,000', 40000, 35000]],
    euros: ['Under €1,300', '€1,300 to €4,000', '€4,000 to €10,000', '€10,000 to €35,000', 'Over €35,000'], ramp: ['#e3ecb4', '#b3cf7c', '#79a94f', '#467c39', '#1f4f2b'],
    about: 'Imagine adding up everything a country earns in a year, then sharing it out equally between all its people. That is the average income per person.',
    care: 'It is only an average. Every country has people with a lot of money and people with very little. Things also cost more in some countries than in others.',
    talk: ['Which continent has the most dark countries? Which has the most light ones?', 'Why might a country with lots of oil have a high income?', 'What can’t this map tell us about people’s lives?'],
    source: 'World Bank: gross national income (GNI) per person, Atlas method, and its yearly exchange rate' },
  people: { name: 'Population', slug: 'population', ask: 'How many people live in each country?', one: 'Population',
    bands: [['Under 1 million', 0], ['1 to 10 million', 1e6], ['10 to 50 million', 1e7], ['50 to 200 million', 5e7], ['Over 200 million', 2e8]], ramp: ['#f8dcb8', '#eeb189', '#d97f58', '#ad4a30', '#702318'],
    about: 'Population means the number of people who live in a place.',
    care: 'A big country does not always have a big population. This map shows how many people there are, not how crowded it feels.',
    talk: ['Find a very large country with fewer people than you expected. Why might that be?', 'Which two countries have over a billion people each?', 'Why do more people live near rivers and coasts than in deserts?'],
    source: 'World Bank. Taiwan, Vatican City and Western Sahara: United Nations, World Population Prospects 2024' },
  climate: { name: 'Climate', slug: 'climate', hues: ['#2f8a57', '#f3d068', '#e98f73', '#6a78b8', '#f3f6fa'], ask: 'What is the weather usually like?', one: 'Climate zones',
    zones: [['Tropical', 'Hot all year, with plenty of rain. Rainforests grow here.'], ['Arid', 'Dry. Very little rain. Deserts and dry grassland.'], ['Temperate', 'Mild. Winters are not too cold. Summers can be warm or hot.'], ['Continental', 'Cold. Long, snowy winters and warmer summers.'], ['Polar', 'Cold all year, even in summer. Ice, snow and tundra.']],
    about: 'Climate is the usual weather of a place over many years. Scientists sort the world into five main groups by temperature and rainfall.',
    care: 'Weather changes from day to day, but climate is the pattern over about 30 years. Climate is also changing as the Earth warms up.',
    talk: ['What do you notice about the climate between the two Tropics?', 'High mountains can be polar even near the Equator. Can you find any?', 'Use the lines of latitude to describe where the polar, temperate and tropical zones are.'],
    source: 'Köppen-Geiger climate zones, Rubel and others (2017)' },
  biomes: { name: 'Biomes', slug: 'biomes', hues: ['#17683f', '#93a63c', '#e5a93a', '#f7df8e', '#d3ab86', '#d2604a', '#62b36c', '#cfdc72', '#2d7c8c', '#aaa0cf', '#f3f6fa'], ask: 'Which plants and animals belong where?', one: 'Biomes',
    about: 'A biome is a large community of plants and animals that suit the same kind of place, such as a rainforest or a desert. The same biome can be found on different continents. Tap a colour to explore it.',
    care: 'This map shows what would grow there naturally. In many places, people have changed the land into farms, towns and roads. Real biomes also blend into each other, without sharp edges.',
    talk: ['Switch between this map and the climate map. Which biomes match which climates?', 'Cyprus has the Mediterranean biome. Where else in the world can you find it?', 'Choose two biomes. How are the animals in each one adapted to live there?'],
    source: 'RESOLVE Ecoregions 2017, put into larger groups for this atlas. Hot and cold deserts are separated using the climate map. The facts about each biome were written for this atlas' },
  physical: { name: 'Mountains and rivers', slug: 'mountains-and-rivers', ask: 'Where are the great mountains, rivers and volcanoes?', one: 'Mountains, rivers and volcanoes',
    about: 'These are physical features: things made by nature, not by people. Brown areas are mountain ranges and blue lines are rivers. Tap a name to find out more.',
    care: 'This map shows some of the best-known features. There are many more! River lengths are rounded, because rivers are hard to measure exactly.',
    talk: ['Which mountain ranges make a border between countries?', 'Which mountain ranges are in the Southern Hemisphere?', 'Many volcanoes stand around the edge of the Pacific Ocean. Why might that be?'],
    source: 'Shapes: Natural Earth. The facts about each feature were written for this atlas' },
  quakes: { name: 'Earthquakes', slug: 'earthquakes', ask: 'Where do strong earthquakes happen?', one: 'Strong earthquakes',
    sizes: [['Magnitude 6 to 7', '#f2a93b', 2.6], ['7 to 8', '#d8472b', 5.5], ['8 or more', '#6d1420', 10]], note: 'Every earthquake of magnitude 6 or more, 2000 to 2025',
    about: 'The ground beneath us is made of huge pieces of rock that move very slowly, about as fast as your fingernails grow. Where two pieces meet, they can get stuck. When they suddenly slip, the ground shakes. That is an earthquake.',
    care: 'Earthquakes also happen where there are no dots. This map leaves out the thousands of smaller ones each year, and anything before 2000. Nobody can say exactly when the next one will come.',
    talk: ['The dots make lines. What do you notice about where the lines go?', 'Look at the mountains and rivers map. Are the volcanoes and high mountains near the dots?', 'Why might a strong earthquake far out at sea do less damage than a weaker one near a city?'],
    source: 'US Geological Survey earthquake catalogue. The facts about the famous earthquakes were written for this atlas' },
  make: { name: 'Products', slug: 'products', ask: 'What does each country produce?', one: 'What it produces',
    bands: [['Under 1%', 0], ['1% to 5%', 1], ['5% to 10%', 5], ['10% to 20%', 10], ['Over 20%', 20]], ramp: ['#f8e29a', '#e6b84c', '#c4872a', '#925a1e', '#573315'],
    about: 'Choose a product to see which countries produce the most of it. The colours show each country’s share of all that is produced in the world.',
    care: 'Producing something is not the same as selling it to other countries. Many countries eat or use most of what they produce. “Factory goods” are compared by their value in money.',
    talk: ['Compare the cocoa map with the climate map. What do you notice?', 'Which foods in your lunch might have come from far away?', 'Which countries produce a lot of oil or gas?'],
    source: 'Crops, milk and fish: UN Food and Agriculture Organization. Oil, gas and coal: Energy Institute. Both through Our World in Data. Factory goods: World Bank' },
  energy: { name: 'Renewable energy', slug: 'renewable-energy', ask: 'How much electricity is renewable?', one: 'Renewable electricity',
    bands: [['Under 10%', 0], ['10% to 25%', 10], ['25% to 50%', 25], ['50% to 75%', 50], ['Over 75%', 75]], ramp: ['#dde6f4', '#a9c0e4', '#6f93cf', '#3f63ad', '#213a74'], note: 'Newest figure for each country, mostly 2024 or 2025',
    about: 'We use energy to make electricity. Renewable sources, such as wind and sunshine, do not run out. Non-renewable sources, such as coal, oil and gas, took millions of years to form. Once they are used, they are gone.',
    care: 'This map is only about electricity. It does not count petrol for cars, or gas burned for heating and cooking. A high percentage also does not mean a country has plenty of electricity: in some countries, many homes have none.',
    talk: ['Cyprus is one of the sunniest countries in Europe. How does it make its electricity now, and how might that change?', 'Switch to the mountains and rivers map. Why might some countries use so much water power?', 'What is good about each source of energy? What problems might it cause?'],
    source: 'Ember and others, through Our World in Data' },
  life: { name: 'Life expectancy', slug: 'life-expectancy', ask: 'How long do people live, on average?', one: 'Life expectancy',
    bands: [['Under 60 years', 0], ['60 to 70 years', 60], ['70 to 75 years', 70], ['75 to 80 years', 75], ['Over 80 years', 80]], ramp: ['#ead7ea', '#c9a5d0', '#a273b0', '#764a8b', '#482a60'],
    about: 'Life expectancy is the number of years a baby born today could expect to live, if things stayed as they are now.',
    care: 'It is an average, not a limit. In every country, many people live much longer. It has gone up almost everywhere in the last hundred years.',
    talk: ['Look at the income map too. Do people live longer where incomes are higher? Is that always true?', 'How do clean water, doctors and good food help people to live longer?', 'Which countries surprise you?'],
    source: 'World Bank. Taiwan, Vatican City and Western Sahara: United Nations, World Population Prospects 2024' },
};
const GOODS = { wheat: 'Wheat', rice: 'Rice', maize: 'Maize', potatoes: 'Potatoes', bananas: 'Bananas', oranges: 'Oranges', cocoa: 'Cocoa', coffee: 'Coffee', sugar: 'Sugar cane', milk: 'Milk', fish: 'Fish', oil: 'Oil', gas: 'Natural gas', coal: 'Coal', factory: 'Factory goods' };

// kind: [name, longitude, latitude, size, one or two sentences, the countries it is in]. For ranges the last number is how wide to look, in degrees.
const LANDFORMS = {
  mountain: { everest: ['Mount Everest', 86.93, 27.99, '8,849 m high', 'The highest mountain in the world. The air at the top is so thin that most climbers carry oxygen.', ['NPL', 'CHN']],
    k2: ['K2', 76.51, 35.88, '8,611 m high', 'The second highest mountain in the world. It is steeper and harder to climb than Everest.', ['PAK', 'CHN']],
    aconcagua: ['Aconcagua', -70.01, -32.65, '6,961 m high', 'The highest mountain in South America, and in the whole world outside Asia.', ['ARG']],
    denali: ['Denali', -151, 63.07, '6,190 m high', 'The highest mountain in North America. Its name means “the high one” in a local language.', ['USA']],
    elbrus: ['Mount Elbrus', 42.44, 43.35, '5,642 m high', 'The highest mountain in Europe. It is an old volcano covered in ice.', ['RUS']],
    blanc: ['Mont Blanc', 6.86, 45.83, 'about 4,806 m high', 'The highest mountain in the Alps. Its name means “white mountain”. A road tunnel runs right underneath it.', ['FRA', 'ITA']],
    troodos: ['Mount Olympus, Troodos', 32.86, 34.94, '1,952 m high', 'The highest mountain in Cyprus. Its rocks were once at the bottom of the sea.', ['CYP']],
    aoraki: ['Aoraki / Mount Cook', 170.14, -43.6, '3,724 m high', 'The highest mountain in New Zealand. Aoraki is its Māori name.', ['NZL']] },
  volcano: { fuji: ['Mount Fuji', 138.73, 35.36, '3,776 m high', 'The highest mountain in Japan. It last erupted in 1707.', ['JPN']],
    etna: ['Mount Etna', 15, 37.75, 'about 3,400 m high', 'One of the most active volcanoes in the world. Farmers grow fruit in the rich soil on its slopes.', ['ITA']],
    santorini: ['Santorini', 25.4, 36.4, '', 'A Greek island in the shape of a ring. It is what was left after a huge eruption about 3,600 years ago.', ['GRC']],
    kilimanjaro: ['Kilimanjaro', 37.35, -3.07, '5,895 m high', 'The highest mountain in Africa. It is close to the Equator, but there is ice at the top.', ['TZA']],
    nyiragongo: ['Nyiragongo', 29.25, -1.52, '3,470 m high', 'Its lava is very runny and can flow downhill quickly. It last reached the city of Goma in 2021.', ['COD']],
    cotopaxi: ['Cotopaxi', -78.44, -.68, '5,897 m high', 'A tall, snowy volcano in the Andes that still erupts.', ['ECU']],
    popo: ['Popocatépetl', -98.62, 19.02, 'about 5,400 m high', 'Its name means “smoking mountain”. Millions of people live close to it.', ['MEX']],
    helens: ['Mount St Helens', -122.19, 46.2, '2,549 m high', 'In 1980 an eruption blew off the top and one side of this mountain.', ['USA']],
    kilauea: ['Kīlauea', -155.29, 19.42, '1,222 m high', 'One of the most active volcanoes in the world, on the island of Hawaii.', ['USA']],
    vesuvius: ['Mount Vesuvius', 14.43, 40.82, '1,281 m high', 'It stands beside the city of Naples. An eruption in the year 79 buried the Roman town of Pompeii.', ['ITA']],
    bromo: ['Mount Bromo', 112.95, -7.94, '2,329 m high', 'A steaming cone inside a wide, sandy crater on the island of Java.', ['IDN']],
    fagradalsfjall: ['Fagradalsfjall', -22.27, 63.89, '385 m high', 'A low mountain in Iceland where lava poured out of the ground in 2021, 2022 and 2023.', ['ISL']],
    eyja: ['Eyjafjallajökull', -19.62, 63.63, 'about 1,650 m high', 'In 2010 its ash cloud stopped thousands of flights across Europe.', ['ISL']],
    krakatoa: ['Krakatoa', 105.42, -6.1, '', 'Its eruption in 1883 was heard thousands of kilometres away.', ['IDN']],
    erebus: ['Mount Erebus', 167.17, -77.53, '3,794 m high', 'A volcano in Antarctica with a lake of hot lava, surrounded by ice.', []] },
  river: { nile: ['River Nile', 31.4, 24.5, 'about 6,650 km long', 'Usually called the longest river in the world. The ancient Egyptians farmed the rich soil beside it.', ['UGA', 'SSD', 'SDN', 'EGY']],
    amazon: ['River Amazon', -60, -3, 'about 6,400 km long', 'It carries more water than any other river. It flows through the biggest rainforest in the world.', ['PER', 'COL', 'BRA']],
    mississippi: ['River Mississippi', -90.7, 37, 'about 3,770 km long', 'It flows from the north of the USA all the way south to the Gulf of Mexico.', ['USA']],
    yangtze: ['River Yangtze', 110, 30.5, 'about 6,300 km long', 'The longest river in Asia. The world’s biggest power station is on it: the Three Gorges Dam.', ['CHN']],
    congo: ['River Congo', 22, 1.8, 'about 4,700 km long', 'The deepest river in the world. It crosses the Equator twice.', ['COD', 'COG', 'AGO']],
    danube: ['River Danube', 19, 46, 'about 2,850 km long', 'It flows through ten countries, more than any other river.', ['DEU', 'AUT', 'SVK', 'HUN', 'HRV', 'SRB', 'ROU', 'BGR', 'MDA', 'UKR']],
    volga: ['River Volga', 47, 52, 'about 3,530 km long', 'The longest river in Europe. It flows into the Caspian Sea.', ['RUS']],
    rhine: ['River Rhine', 7.5, 50.4, 'about 1,230 km long', 'It starts in the Alps and ends in the North Sea. Big barges carry goods along it.', ['CHE', 'LIE', 'AUT', 'DEU', 'FRA', 'NLD']],
    ganges: ['River Ganges', 82, 25.4, 'about 2,500 km long', 'A holy river for Hindus. Hundreds of millions of people live near it.', ['IND', 'BGD']],
    indus: ['River Indus', 69, 28.5, 'about 3,180 km long', 'One of the world’s first great civilisations grew up beside it, over 4,000 years ago.', ['CHN', 'IND', 'PAK']],
    mekong: ['River Mekong', 104.8, 16, 'about 4,350 km long', 'It flows through six countries. Millions of people catch fish in it.', ['CHN', 'MMR', 'LAO', 'THA', 'KHM', 'VNM']],
    niger: ['River Niger', 0, 16, 'about 4,180 km long', 'It curves up to the edge of the Sahara Desert, then turns back towards the sea.', ['GIN', 'MLI', 'NER', 'BEN', 'NGA']],
    zambezi: ['River Zambezi', 30, -15.6, 'about 2,570 km long', 'It pours over Victoria Falls, one of the biggest waterfalls in the world.', ['ZMB', 'AGO', 'NAM', 'BWA', 'ZWE', 'MOZ']],
    murray: ['River Murray', 141, -34.1, 'about 2,510 km long', 'The longest river in Australia. Farms use its water to grow food.', ['AUS']] },
  range: { himalayas: ['Himalayas', 84, 29.5, 'The highest mountain range', 'These mountains are still growing a few millimetres a year, as two pieces of the Earth’s crust push together.', ['PAK', 'IND', 'NPL', 'BTN', 'CHN'], 14],
    andes: ['Andes', -69, -20, 'about 7,000 km long', 'The longest mountain range on land. It runs down the whole of western South America.', ['VEN', 'COL', 'ECU', 'PER', 'BOL', 'CHL', 'ARG'], 30],
    rockies: ['Rocky Mountains', -112, 46, 'about 4,800 km long', 'Bears, elk and mountain goats live in these mountains.', ['CAN', 'USA'], 17],
    alps: ['Alps', 10.5, 46.7, 'about 1,200 km long', 'Europe’s most famous range, known for skiing. Rivers such as the Rhine start here.', ['FRA', 'CHE', 'ITA', 'LIE', 'DEU', 'AUT', 'SVN', 'MCO'], 7],
    urals: ['Ural Mountains', 59.5, 60, 'about 2,500 km long', 'They are often used as the line between Europe and Asia.', ['RUS', 'KAZ'], 14],
    atlas: ['Atlas Mountains', -3, 33, 'about 2,500 km long', 'They stand between the Mediterranean coast and the Sahara Desert.', ['MAR', 'DZA', 'TUN'], 9],
    caucasus: ['Caucasus', 44.5, 42.4, 'about 1,200 km long', 'They stretch from the Black Sea to the Caspian Sea.', ['RUS', 'GEO', 'AZE', 'ARM'], 7],
    dividing: ['Great Dividing Range', 148.5, -26, 'about 3,500 km long', 'It runs down the east of Australia, where most Australians live.', ['AUS'], 15] },
};
const KINDS = { mountain: 'Mountain', volcano: 'Volcano', river: 'River', range: 'Mountain range', quake: 'Earthquake' };
const QUAKES = {
  valdivia: ['Chile, 1960', -73.41, -38.14, 'magnitude 9.5', 'The strongest earthquake ever recorded. It made giant waves, called a tsunami, that crossed the whole Pacific Ocean to Hawaii and Japan.', ['CHL']],
  alaska: ['Alaska, 1964', -147.34, 60.91, 'magnitude 9.2', 'The strongest ever recorded in North America. The ground shook for more than four minutes, and some land was lifted up by several metres.', ['USA']],
  francisco: ['San Francisco, 1906', -122.55, 37.75, 'magnitude 7.9', 'The shaking broke gas and water pipes. Fires then burned for days, and did even more damage than the shaking.', ['USA']],
  mexico: ['Mexico, 1985', -102.53, 18.19, 'magnitude 8.0', 'It began near the coast, but Mexico City was badly damaged, more than 300 km away. The city stands on the soft mud of an old lake, which made the shaking stronger.', ['MEX']],
  haiti: ['Haiti, 2010', -72.57, 18.44, 'magnitude 7.0', 'This was weaker than others on this map, but it began close to a big city and not far below the surface. Many buildings were not made to stand up to shaking.', ['HTI']],
  ocean: ['Indian Ocean, 2004', 95.98, 3.3, 'magnitude 9.1', 'It lifted the sea floor and caused a huge tsunami that reached many countries. Afterwards, countries around the Indian Ocean worked together to build a warning system.', ['IDN', 'THA', 'LKA', 'IND']],
  tohoku: ['Japan, 2011', 142.37, 38.3, 'magnitude 9.1', 'It caused a powerful tsunami. In Tokyo, tall buildings swayed but stayed standing, because they are designed to bend.', ['JPN']],
  nepal: ['Nepal, 2015', 84.73, 28.23, 'magnitude 7.8', 'It started landslides in the Himalayas and damaged old temples in Kathmandu. Many have been rebuilt since.', ['NPL']],
  kaikoura: ['New Zealand, 2016', 173.05, -42.74, 'magnitude 7.8', 'It lifted parts of the sea floor right out of the water. Landslides blocked the main coast road for more than a year.', ['NZL']],
  cyprus: ['Cyprus, 2022', 31.94, 35.23, 'magnitude 6.6', 'It began under the sea to the west of the island. People felt it all over Cyprus, but it did little damage.', ['CYP']],
  kamchatka: ['Kamchatka, 2025', 160.24, 52.49, 'magnitude 8.8', 'One of the strongest ever recorded. Many places around the Pacific Ocean had tsunami warnings, which gave people time to move to higher ground.', ['RUS']],
};
// The named lines of latitude and longitude
const GLOBE = [['Arctic Circle', 66.56], ['Tropic of Cancer', 23.44], ['Equator', 0], ['Tropic of Capricorn', -23.44], ['Antarctic Circle', -66.56]];

// The eleven biomes, in the order of their colours: id: [name, what it is like, plants, animals, how living things are adapted, photo, what the photo shows]
const BIOMES = {
  rainforest: ['Tropical rainforest', 'Hot and wet all year. More kinds of plants and animals live here than in any other biome on land.', 'Tall trees packed close together, with vines and orchids', 'Orangutans in Asia, sloths in South America, chimpanzees in Africa',
    ['Many leaves have pointed tips, so heavy rain runs off quickly.', 'Orangutans have long, strong arms for climbing from tree to tree.'], 'biomes/rainforest', 'A river through tropical rainforest'],
  dryforest: ['Tropical dry forest', 'Hot all year, with heavy rain for some months and almost none for the rest.', 'Teak and baobab trees', 'Tigers in India, lemurs in Madagascar',
    ['Many trees drop their leaves in the dry season to save water.', 'Baobabs store water in their fat trunks.'], 'MDG-place', 'Baobab trees in Madagascar'],
  savanna: ['Savanna', 'Tropical grassland with scattered trees. It is warm all year, with a wet season and a dry season.', 'Tall grasses and acacia trees', 'Zebras, giraffes, lions and elephants in Africa, kangaroos in Australia',
    ['Giraffes can reach leaves that other animals can’t.', 'Grasses grow back from their roots after a drought or a fire.'], 'KEN-place', 'Zebras and wildebeest in Kenya'],
  hotdesert: ['Hot desert', 'Very little rain. Days can be extremely hot, but nights are often cold.', 'Cacti in the Americas, date palms near water in Africa and Asia', 'Fennec foxes, camels and scorpions',
    ['Cacti store water in their thick stems.', 'A fennec fox loses heat through its huge ears.'], 'NAM-place', 'A sand dune in Namibia'],
  colddesert: ['Cold desert', 'Dry like a hot desert, but winters are freezing.', 'Small tough shrubs and grasses', 'Bactrian camels, gazelles and jerboas',
    ['Bactrian camels grow a thick winter coat, then shed it in summer.', 'Desert shrubs have deep roots to reach water, and tiny leaves that lose very little.'], 'biomes/cold-desert', 'The Gobi Desert in Mongolia'],
  mediterranean: ['Mediterranean', 'Hot, dry summers and mild, wet winters. This is the natural biome of Cyprus.', 'Olive trees, pines, tough shrubs, and herbs such as thyme', 'Mouflon in Cyprus, lizards, tortoises and eagles',
    ['Olive leaves are small and tough, so they lose little water in summer.', 'Many plants do most of their growing in the wetter, cooler months.'], 'ZAF-place', 'Table Mountain in South Africa. This biome is found there too.'],
  temperate: ['Temperate forest', 'Four seasons, with rain through the year.', 'Oak, beech and maple trees. In some places, conifers', 'Deer, foxes, badgers and owls',
    ['Many trees drop their leaves in autumn, then grow new ones in spring.', 'Hedgehogs hibernate through the winter, when food is hard to find.'], 'biomes/temperate-forest', 'A beech wood in autumn'],
  grassland: ['Cool grassland', 'Too dry, or too high up, for many trees. It includes the prairies of North America, the steppes of Asia and high mountain meadows.', 'Grasses and wild flowers', 'Bison in North America, wild horses and marmots in Asia',
    ['Long roots help grasses to find water, and to survive being eaten.', 'Marmots dig burrows, because there are few trees to hide behind.'], 'MNG-place', 'Grassland in Mongolia'],
  taiga: ['Taiga', 'Also called boreal forest. Winters are long and snowy, and summers are short. It is the largest forest on Earth.', 'Pine, spruce and fir trees', 'Moose, brown bears, lynx and reindeer',
    ['Snow slides off the sloping branches of spruce and fir trees.', 'Brown bears spend the coldest months asleep in a den.'], 'FIN-animal', 'A reindeer in the snowy forest of Finland'],
  tundra: ['Tundra', 'Cold and windy, with almost no trees. Below the surface, much of the ground stays frozen all year.', 'Mosses, lichens and tiny shrubs', 'Reindeer, Arctic foxes, musk oxen and snowy owls',
    ['Plants grow close to the ground, out of the wind.', 'Many Arctic foxes turn white in winter, so they are hard to see in the snow.'], 'GRL-animal', 'A polar bear walking along a shore in the Arctic'],
  ice: ['Ice', 'Covered in ice all year. Most of Antarctica and Greenland looks like this.', 'Almost none', 'Hardly any live on the ice itself. Penguins and seals live around the edge of Antarctica',
    ['Seals and penguins have a thick layer of fat to keep them warm.', 'Emperor penguins huddle together and take turns in the middle.'], 'GRL-place', 'Ice in Greenland'],
};
THEMES.biomes.zones = Object.values(BIOMES);

// The drawing and the extra words behind "How earthquakes happen"
THEMES.quakes.extra = `<svg class="cut" viewBox="0 0 640 330" role="img" aria-label="A slice through the ground. The earthquake starts at the focus, deep underground. The epicentre is on the surface, straight above it. Shockwaves spread out from the focus.">
<rect width="640" height="330" fill="#bfe1de"/><path d="M0 118 60 104 130 112 214 88 300 108 640 108V330H0Z" fill="#a8bf74"/><path d="M0 134 60 122 130 128 214 106 300 124 640 124V330H0Z" fill="#c99a5f"/><path d="M0 196 300 186 640 190V330H0Z" fill="#b07d49"/><path d="M0 262 300 252 640 258V330H0Z" fill="#91623a"/>
<g class="waves" fill="none" stroke="#fff8e8" stroke-width="4"><circle cx="330" cy="236" r="44"/><circle cx="330" cy="236" r="80"/><circle cx="330" cy="236" r="116"/></g>
<path d="M352 108 318 266 306 330" fill="none" stroke="#352a22" stroke-width="5" stroke-linejoin="round"/><path d="M330 224V104" stroke="#8f2a22" stroke-width="3" stroke-dasharray="7 6"/>
<g fill="#fff8e8" stroke="#352a22" stroke-width="2.500"><path d="M426 108V78h40v30zM420 78l26-20 26 20z"/><path d="M486 108V48h34v60z"/><path d="M536 108V84h36v24zM530 84l24-18 24 18z"/></g><path d="M494 60h7M505 60h7M494 74h7M505 74h7M494 88h7M505 88h7" stroke="#352a22" stroke-width="6"/>
<circle cx="330" cy="236" r="13" fill="#d8472b" stroke="#fff8e8" stroke-width="4"/><circle cx="330" cy="107" r="9" fill="#fff8e8" stroke="#8f2a22" stroke-width="5"/>
<g font-family="Andika,sans-serif" font-weight="700" font-size="21" fill="#352a22" stroke="#fff8e8" stroke-width="5" paint-order="stroke" stroke-linejoin="round"><text x="316" y="82" text-anchor="end">Epicentre</text><text x="306" y="243" text-anchor="end">Focus</text><text x="452" y="216">Shockwaves</text></g></svg>
<ul><li><b>Focus:</b> the place underground where the rock slips.</li><li><b>Epicentre:</b> the point on the surface straight above the focus. The shaking is usually strongest here.</li><li><b>Shockwaves:</b> they spread out in every direction, like ripples in a pond.</li></ul>
<h3>What can an earthquake do?</h3><ul><li>Damage buildings, roads, bridges and pipes.</li><li>Start landslides on steep hills.</li><li>Cause a tsunami, if the sea floor suddenly moves.</li></ul>
<h3>How do people stay safer?</h3><ul><li>If the ground shakes: <b>drop, cover and hold on</b>. Get down low, shelter under a strong table and hold on to it.</li><li>Engineers design buildings that can bend without falling.</li></ul>`;

// Where electricity comes from, in the order of the numbers in data/upper.json: [name, colour, renewable?, what it is]
const SOURCES = [['Water', '#2f7fb5', 1, 'Rushing water turns a turbine, usually at a dam on a river.'], ['Wind', '#93cdcb', 1, 'Wind turns the blades of a turbine, on land or at sea.'], ['Sun', '#f4c62f', 1, 'Solar panels turn sunlight into electricity.'],
  ['Plants and underground heat', '#6aa84f', 1, 'Burning wood, crops or waste, or using hot water and steam from deep underground.'], ['Nuclear', '#a58bc4', 0, 'Splitting tiny particles of uranium gives heat. It makes very little greenhouse gas, but uranium has to be mined and the waste stays dangerous for a very long time.'],
  ['Coal', '#3d3634', 0, 'A black rock made from ancient plants. It is burned for heat.'], ['Natural gas', '#d08a5c', 0, 'A gas found underground. It is burned for heat.'], ['Oil', '#7a4632', 0, 'A thick liquid found underground. It is burned for heat.']];
// The choices above the map: [button, which sources it adds up, the end of the question]
const POWER = { renew: ['All renewables', [0, 1, 2, 3]], water: ['Water', [0], 'water'], wind: ['Wind', [1], 'the wind'], sun: ['Sun', [2], 'the sun'], fossil: ['Coal, oil and gas', [5, 6, 7], 'coal, oil and gas'] };
{ const list = r => '<ul class="sources">' + SOURCES.filter(s => !!s[2] === r).map(([n, c, , w]) => `<li><i style="background:${c}"></i><div><b>${n}:</b> ${w}</div></li>`).join('') + '</ul>';
  THEMES.energy.extra = `<div class="sorts"><div><h3>Renewable</h3>${list(true)}</div><div><h3>Non-renewable</h3>${list(false)}</div></div><p>Coal, oil and gas are called <b>fossil fuels</b>. Burning them gives off carbon dioxide, which warms the planet.</p>`; }
