/*
 * Santa Tracker data.
 *
 * TIMES: every stop has `off` (UTC offset in hours on Dec 25) and `m`
 * (minutes after LOCAL midnight; negative = before midnight).
 * Stops without `m` get an automatic value so Santa starts early in the
 * Pacific (9pm local) and is at midnight local by the time he reaches the
 * Americas. House times are fixed on purpose.
 *
 * To change a house: edit its entry below. `icon` is any emoji.
 * `msg` is Santa's note in the popup. `cookie` is [kind, how many] for the cookie meter.
 * Pins are general (city-level), not exact addresses.
 */
window.SANTA_DATA = {
  year: 2026,
  launchT: 6, // hours after Dec 24 00:00 UTC that Santa leaves the North Pole
  pole: { lat: 83, lon: -157.4 },

  houses: [
    { id: 'jordan', name: "Jordan & Scottie's House", short: 'Jordan & Scottie', icon: '🚒', color: '#e8590c',
      msg: "Ho ho HO, Jordan & Scottie! My reindeer are zooming your way and Rudolph's nose is glowing extra bright tonight! 🔴", cookie: ["chocolate chip", 6],
      place: 'Denver, CO', lat: 39.62, lon: -104.89, tz: 'America/Denver', off: -7, m: -30, cluster: 'CO', ci: 0 },
    { id: 'mason', name: "Mason & Kendall's House", short: 'Mason & Kendall', icon: '🚛', svg: 'garbage', color: '#2f9e44',
      msg: "Jingle jingle, Mason & Kendall! My sleigh is packed with surprises and I'm coming in fast. Hold on to your stockings! 🧦", cookie: ["sugar", 5],
      place: 'Highlands Ranch, CO', lat: 39.55, lon: -104.97, tz: 'America/Denver', off: -7, m: -20, cluster: 'CO', ci: 1 },
    { id: 'hudson', name: "Hudson's House", short: 'Hudson', icon: '🦖', color: '#1c7ed6',
      msg: "Ho ho ho, Hudson! Dasher and Dancer are racing each other to your house. Snuggle in, close your eyes, and dream big! ✨", cookie: ["gingerbread", 8],
      place: 'Lakewood, CO', lat: 39.70, lon: -105.12, tz: 'America/Denver', off: -7, m: -10, cluster: 'CO', ci: 2 },
    { id: 'holly', name: "Holly & Steve's House", short: 'Holly & Steve', icon: '🦌', color: '#9c36b5',
      msg: "Merry Christmas, Holly & Steve! Way out where it's quiet and snowy, my sleigh bells will sound extra loud. Jingle jingle! 🔔", cookie: ["peanut butter", 7],
      place: 'North of Boulder, CO', lat: 40.20, lon: -105.35, tz: 'America/Denver', off: -7, m: 0, cluster: 'CO', ci: 3 },
    { id: 'theo', name: "Theo & Everly's House", short: 'Theo & Everly', icon: '🏒', svg: 'hockey', color: '#e03131',
      msg: "Brrr, it's snowy up there, Theo & Everly, and my reindeer LOVE it! We'll glide in on a sparkly snow trail. Save me a cookie! ❄️", cookie: ["maple", 5],
      place: 'Swift Current, Saskatchewan', lat: 50.29, lon: -107.79, tz: 'America/Regina', off: -6, m: -10 },
    { id: 'terry', name: "Auntie Terry's House", short: 'Auntie Terry', icon: '🐱', color: '#0c8599',
      msg: "Ho ho ho! The elves told me everyone at Auntie Terry's house has been wonderful this year. I'm loading up the very best presents now! 🧝", cookie: ["snickerdoodle", 7],
      place: 'Buffalo Grove, IL', lat: 42.15, lon: -87.96, tz: 'America/Chicago', off: -6, m: -30 },
    { id: 'ahmama', name: "Ahmama & Ahpapa's House", short: 'Ahmama & Ahpapa', icon: '🐊', color: '#74b816',
      msg: "Ahmama & Ahpapa, you're my FIRST family stop tonight! Rudolph spotted the sunshine from way up high. Here comes the sleigh! 🛷", cookie: ["lemon sugar", 6],
      place: 'St. Augustine, FL', lat: 29.90, lon: -81.31, tz: 'America/New_York', off: -5, m: 0 },
    { id: 'grandma', name: "Grandma & Grandpa's House", short: 'Grandma & Grandpa', icon: '🌵', color: '#f08c00',
      msg: "Grandma & Grandpa, the desert sky is full of stars, which is perfect for flying! Watch for sleigh tracks in the morning. Yee-haw, ho ho ho! 🌵", cookie: ["star-shaped", 6],
      place: 'Goodyear, AZ', lat: 33.44, lon: -112.36, tz: 'America/Phoenix', off: -7, m: 20 },
    { id: 'sadie', name: "Sadie & Sabrina's House", short: 'Sadie & Sabrina', icon: '🦄', color: '#d6336c',
      msg: "Sadie & Sabrina, I saved a sparkly stop for last! The reindeer are doing a happy dance over the bay just for you. Woo-hoo! 🦄", cookie: ["rainbow sprinkle", 9],
      place: 'San Francisco, CA', lat: 37.77, lon: -122.42, tz: 'America/Los_Angeles', off: -8, m: 30 }
  ],

  // Route in the order Santa flies it (west, sweeping north and south).
  // Strings are house ids. Arrays: [name, lat, lon, UTC offset, greeting, fun fact, options]
  // Options: cookie (milk and cookie stop), m (force local minutes after midnight),
  // pass (a joke on the way in: `from` is how far along the flight it starts, 0 to 1,
  // `status` shows at the top until he lands, `note` pops up once for a few seconds).
  route: [
    ['Kiritimati, Kiribati', 1.87, -157.4, 14, 'Merry Christmas!', "It's the first big place on Earth to reach Dec 25. Its name is the local spelling of the word Christmas!"],
    ['Suva, Fiji', -18.14, 178.44, 12, 'Bula!', 'Fiji has more than 300 islands, so Santa does a lot of island hopping.'],
    ['Auckland, New Zealand', -36.85, 174.76, 13, 'Meri Kirihimete!', "It's summer in New Zealand, so lots of families eat Christmas dinner at the beach."],
    ['Sydney, Australia', -33.87, 151.21, 11, 'Merry Christmas, mate!', 'Christmas is in summer here, so many families swim and have a barbecue.', { cookie: true }],
    ['Port Moresby, Papua New Guinea', -9.44, 147.18, 10, 'Meri Krismas!', 'Papua New Guinea has more than 800 languages, more than anywhere else on Earth.'],
    ['Tokyo, Japan', 35.68, 139.69, 9, 'Meri Kurisumasu!', 'Many families in Japan eat fried chicken for Christmas dinner.'],
    ['Seoul, South Korea', 37.57, 126.98, 9, 'Meri Keuriseumaseu!', 'Christmas is a public holiday in South Korea.'],
    ['Manila, Philippines', 14.6, 120.98, 8, 'Maligayang Pasko!', 'The Philippines is famous for one of the longest Christmas seasons in the world. It starts in September!'],
    ['Beijing, China', 39.9, 116.4, 8, "Shèngdàn kuàilè!", 'People in China sometimes give apples on Christmas Eve, because the word for apple sounds like the word for peace.'],
    ['Hong Kong', 22.3, 114.17, 8, 'Merry Christmas!', "Hong Kong's harbor puts on a giant lights show every night."],
    ['Singapore', 1.35, 103.82, 8, 'Merry Christmas!', 'Orchard Road in Singapore is covered in giant Christmas lights.'],
    ['Jakarta, Indonesia', -6.2, 106.85, 7, 'Selamat Natal!', 'Jakarta is one of the most crowded cities on Earth.'],
    ['Perth, Australia', -31.95, 115.86, 8, 'Merry Christmas!', 'Perth is one of the most isolated big cities in the world.'],
    ['Bangkok, Thailand', 13.75, 100.5, 7, 'Sawasdee!', "Bangkok's full ceremonial name is one of the longest city names in the world."],
    ['Dhaka, Bangladesh', 23.81, 90.41, 6, 'Shubho Borodin!', 'Dhaka is known as the rickshaw capital of the world.'],
    ['Delhi, India', 28.61, 77.21, 5.5, 'Merry Christmas!', 'Some families in India decorate banana or mango trees instead of pine trees.'],
    ['Mumbai, India', 19.08, 72.88, 5.5, 'Merry Christmas!', 'Mumbai is home to Bollywood, one of the biggest movie industries in the world.'],
    ['Dubai, UAE', 25.2, 55.27, 4, 'Eid milad majid!', "Dubai has the world's tallest building, the Burj Khalifa. Santa gets a great view from up there.", { cookie: true,
      pass: { from: 0.5, status: 'Santa is number 412 in line at the Strait of Hormuz 🚢', note: '🚢 Slight delay at the Strait of Hormuz. Then Santa remembered the sleigh flies. 🛷' } }],
    ['Moscow, Russia', 55.75, 37.62, 3, 'S Rozhdestvom!', 'Many Russian families celebrate Christmas on January 7. Grandfather Frost brings gifts on New Year.'],
    ['Istanbul, Turkey', 41.01, 28.98, 3, 'Mutlu Noeller!', 'Istanbul sits on two continents, Europe and Asia.'],
    ['Cairo, Egypt', 30.04, 31.24, 2, 'Eid milad majid!', 'Santa flies right past pyramids that are about 4,500 years old.'],
    ['Nairobi, Kenya', -1.29, 36.82, 3, 'Krismasi njema!', 'Nairobi has a national park right next to the city, with lions and giraffes.'],
    ['Cape Town, South Africa', -33.92, 18.42, 2, 'Geseënde Kersfees!', "It's summer at the bottom of Africa. Table Mountain makes a great parking spot for a sleigh."],
    ['Lagos, Nigeria', 6.52, 3.38, 1, 'Merry Christmas!', 'Lagos is one of the biggest cities in Africa.'],
    ['Paris, France', 48.86, 2.35, 1, 'Joyeux Noël!', 'French children put their shoes by the fireplace for Père Noël to fill.', { cookie: true }],
    ['London, England', 51.51, -0.13, 0, 'Happy Christmas!', 'Many UK families pull Christmas crackers at dinner and wear the paper crowns inside.'],
    ['Reykjavik, Iceland', 64.15, -21.94, 0, 'Gleðileg jól!', 'Iceland has 13 Yule Lads who leave small gifts in shoes during the 13 nights before Christmas.'],
    ['Rio de Janeiro, Brazil', -22.91, -43.17, -3, 'Feliz Natal!', 'Rio has a giant floating Christmas tree in its lagoon.'],
    ["St. John's, Canada", 47.56, -52.71, -3.5, 'Merry Christmas!', "St. John's is the most easterly city in North America, so Santa gets there first on the continent."],
    ['Bogotá, Colombia', 4.71, -74.07, -5, '¡Feliz Navidad!', 'Colombia starts its Christmas season on December 7 with a night of candles and lanterns.', { m: -120 }],
    ['New York City, USA', 40.71, -74.0, -5, 'Merry Christmas!', 'A giant Christmas tree is lit at Rockefeller Center in New York every year.', { m: -60, cookie: true }],
    'ahmama',
    'terry',
    'theo',
    'jordan',
    'mason',
    'hudson',
    'holly',
    'grandma',
    'sadie',
    ['Anchorage, Alaska', 61.22, -149.9, -9, 'Merry Christmas!', 'A town called North Pole really exists in Alaska, and it gets lots of letters for Santa.', { m: 60 }],
    ['Honolulu, Hawaii', 21.31, -157.86, -10, 'Mele Kalikimaka!', 'In Hawaii, Santa Claus is called Kanakaloka.', { m: 120 }],
    ['Pago Pago, American Samoa', -14.28, -170.7, -11, 'Talofa!', 'American Samoa is one of the very last places on Earth to wake up on Christmas morning.', { m: 240 }],
    ['Baker Island', 0.19, -176.48, -12, 'Last stop!', 'Nobody lives on Baker Island. It is home to seabirds and sea turtles, so Santa leaves them a thank-you.', { m: 360 }]
  ]
};
