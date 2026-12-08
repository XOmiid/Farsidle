// Only recordings with audioUrl become daily answers. The other titles are valid guesses.
export const RAP_HIT_NAMES = {
  '2007-01': ['تابستون کوتاهه', 'زدبازی'],
  '2010-01': ['یه روز خوب میاد', 'هیچکس'],
  '2011-yt-0hqsdmNiEfk': ['سرباز وطن', 'یاس'],
  '2014-yt-boaYuc-GgHM': ['نمی‌ترسم', 'علی سورنا'],
  '2016-yt-cxIcElaoNhg': ['بغض یعنی', 'یاس'],
  '2017-yt-gGSgOARZoF0': ['سرکوب', 'یاس'],
  '2017-yt-gXkEiKq7L6g': ['کلافگی', 'رضا پیشرو'],
  '2017-yt-28bydoELtRw': ['رپ گیم', 'رضا پیشرو و علی اوج'],
  '2019-yt-tA9hfyGvy1w': ['تنگی نفس', 'شایع'],
  '2020-yt-ry9kgaWkiHQ': ['۱۲ به بعد', 'حصین و سهراب ام‌جی'],
  '2021-yt-E4v9eS3_roA': ['کولی', 'فدایی'],
};

const rap = [
  [
    'nasakhe-noskhe',
    'نسخه نسخه',
    'هیپ‌هاپولوژیست',
    'Nasakhe Noskhe',
    'Hiphopologist',
    'hiphopologistsoroush/nasakhe-noskhe',
  ],
  ['damn-things', 'Damn Things', 'دورچی', 'دم تینگز', 'Dorcci', 'dorcci/damn-things'],
  [
    'nafahmidam',
    'نفهمیدم',
    'علی یاسینی و پوری',
    'Nafahmidam',
    'Ali Yasini Poori',
    'godpoori/nafahmidam',
  ],
];

const pop = [
  ['behet-ghol-midam', 'بهت قول میدم', 'محسن یگانه', 'Behet Ghol Midam', 'Mohsen Yeganeh'],
  ['bi-ehsas', 'بی‌احساس', 'شادمهر عقیلی', 'Bi Ehsas', 'Shadmehr Aghili'],
  ['yeki-hast', 'یکی هست', 'مرتضی پاشایی', 'Yeki Hast', 'Morteza Pashaei'],
  ['gentleman', 'جنتلمن', 'ساسی', 'Gentleman', 'Sasy Mankan'],
  [
    'sange-saboor',
    'سنگ صبور',
    'محسن چاوشی',
    'Sange Saboor',
    'Mohsen Chavoshi',
    'hossein_t/mohsen-chavoshi-sange-saboor',
  ],
  ['baraye', 'برای', 'شروین حاجی‌پور', 'Baraye', 'Shervin Hajipour', 'shervinine/baraye'],
  ['havaye-del', 'هوای دل', 'رضا بهرام', 'Havaye Del', 'Reza Bahram', 'rezabahram/havaye-del'],
  [
    'adame-sabegh',
    'آدم سابق',
    'رضا بهرام',
    'Adame Sabegh',
    'Reza Bahram',
    'rezabahram/adame-sabegh-reza-bahram',
  ],
  [
    'baroon-delam-khast',
    'بارون دلم خواست',
    'شادمهر عقیلی',
    'Baroon Delam Khast',
    'Shadmehr Aghili',
    'realshadmehr/baroon-delam-khast',
  ],
  [
    'daste-man-nist',
    'دست من نیست',
    'شادمهر عقیلی',
    'Daste Man Nist',
    'Shadmehr Aghili',
    'realshadmehr/shadmehr-daste-man-nist-official-music-video-4k',
  ],
  [
    'gole-eshgh',
    'گل عشق',
    'رضا بهرام',
    'Gole Eshgh',
    'Reza Bahram',
    'rezabahram/gole-eshgh-reza-bahram',
  ],
  ['100-baar', 'صد بار', 'باران', '100 Baar', 'Baran', 'baranmusique/baran-100-baar'],
  [
    'chatre-khis',
    'چتر خیس',
    'حامد همایون',
    'Chatre Khis',
    'Hamed Homayoun',
    'hamedhomayoun/hamed-homayoun-chatre-khis',
  ],
];

const classics = [
  ['soghati', 'سوغاتی', 'هایده', 'Soghati', 'Hayedeh'],
  ['age-ye-rooz', 'اگه یه روز', 'فرامرز اصلانی', 'Age Ye Rooz', 'Faramarz Aslani'],
  ['booye-gandom', 'بوی گندم', 'داریوش', 'Booye Gandom', 'Dariush Eghbali'],
  ['deldadeh', 'دلداده', 'مهستی', 'Deldadeh', 'Mahasti'],
  ['jomeh', 'جمعه', 'فرهاد مهراد', 'Jomeh', 'Farhad Mehrad'],
  ['morgh-e-sahar', 'مرغ سحر', 'محمدرضا شجریان', 'Morgh-e Sahar', 'Mohammad Reza Shajarian'],
  [
    'gole-yakh',
    'گل یخ',
    'کوروش یغمایی',
    'Gole Yakh',
    'Kourosh Yaghmaei',
    'kouroshyaghmaei/gole-yakh',
  ],
  ['aashti', 'آشتی', 'هایده', 'Aashti', 'Hayedeh', 'lyraentertainment/aashti'],
  [
    'oomadi',
    'اومدی صداتو قربون',
    'ستار',
    'Oomadi Sedato Ghorboon',
    'Sattar',
    'lyraentertainment/sattar-oomadi-sedato-ghorboon',
  ],
  ['do-panjereh', 'دو پنجره', 'گوگوش', 'Do Panjereh', 'Googoosh', 'googooshmusic/do-panjereh-2'],
  ['mordab', 'مرداب', 'گوگوش', 'Mordab', 'Googoosh', 'googooshmusic/mordab-1'],
  [
    'gole-bi-goldoon',
    'گل بی‌گلدون',
    'گوگوش',
    'Gole Bee Goldoon',
    'Googoosh',
    'googooshmusic/gole-bee-goldoon-1',
  ],
  [
    'gharibe-ashena',
    'غریب آشنا',
    'گوگوش',
    'Gharibe Ashena',
    'Googoosh',
    'googooshmusic/gharibe-ashena',
  ],
  [
    'kaj-kola-khan',
    'کج کلاه خان',
    'گوگوش',
    'Kaj Kola Khan',
    'Googoosh',
    'googooshmusic/kaj-kola-khan',
  ],
];

function withGenre(rows, genre) {
  return rows.map(([id, title, artist, romanizedTitle, romanizedArtist, soundcloudPath]) => ({
    id: genre + '-' + id,
    genre,
    title,
    artist,
    aliases: [romanizedTitle, romanizedArtist],
    ...(soundcloudPath && { soundcloudUrl: 'https://soundcloud.com/' + soundcloudPath }),
  }));
}

const CC_BY_SA = 'https://creativecommons.org/licenses/by-sa/4.0/';
const THIRTY_SECONDS = 'گزیدهٔ ۳۰ ثانیه‌ای';

const POP_RECORDINGS = [
  ['baran', 'باران', 'Baran', true],
  ['rozegar', 'روزگار', 'Rozegar', true],
  ['deltangi', 'دلتنگی', 'Deltangi'],
  ['parvaz', 'پرواز', 'Parvaz'],
  ['madar', 'مادر', 'Madar'],
  ['padar', 'پدر', 'Padar'],
].map(([slug, title, romanized, trimmed]) => ({
  id: 'pop-' + slug + '-safari',
  genre: 'pop',
  title,
  artist: 'محمد صفری',
  aliases: [romanized, 'Mohammad Safari'],
  audioUrl: '/music/' + slug + '.mp3',
  credit: {
    source: 'https://freemusicarchive.org/music/mohammad-safari/deltangi/' + slug + '/',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC_BY_SA,
    edit: trimmed ? THIRTY_SECONDS + ' با حذف سکوت ابتدایی' : THIRTY_SECONDS,
  },
}));

export const SONGDLE_RECORDINGS = [
  {
    id: 'rap-abarghahraman',
    genre: 'rap',
    title: 'ابرقهرمان',
    artist: 'صدرا زندیه',
    aliases: ['ابر قهرمان', 'AbarGhahraman', 'SuperHero', 'Sadra Zandieh'],
    audioUrl: '/music/abarghahraman.mp3',
    credit: {
      source: 'https://commons.wikimedia.org/wiki/File:AbarGhahraman_(SuperHero).wav',
      license: 'CC BY-SA 4.0',
      licenseUrl: CC_BY_SA,
      edit: THIRTY_SECONDS,
    },
  },
  ...POP_RECORDINGS,
  {
    id: 'classic-ey-iran',
    genre: 'classic',
    title: 'ای ایران',
    artist: 'روح‌الله خالقی · اجرای سنتور از Iran-persian',
    aliases: ['Ey Iran', 'Ruhollah Khaleqi'],
    audioUrl: '/music/ey-iran.mp3',
    credit: {
      source: 'https://commons.wikimedia.org/wiki/File:Ey_Iran_(Santoor).ogg',
      license: 'CC BY-SA 4.0',
      licenseUrl: CC_BY_SA,
      edit: THIRTY_SECONDS + ' با حذف سکوت ابتدایی',
    },
  },
  {
    id: 'classic-salam-e-shah',
    genre: 'classic',
    title: 'سلام شاه',
    artist: 'آلفرد لومر',
    aliases: ['سلام شاهی', 'Salam-e Shah', 'Alfred Lemaire'],
    audioUrl: '/music/salam-e-shah.mp3',
    credit: {
      source: 'https://commons.wikimedia.org/wiki/File:Salam-e_shah_1906.ogg',
      license: 'Public Domain',
      licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/',
      edit: THIRTY_SECONDS + ' با حذف سکوت ابتدایی',
    },
  },
  {
    id: 'classic-bayati-shiraz',
    genre: 'classic',
    title: 'بیات شیراز',
    artist: 'پاول مایسورادزه',
    aliases: ['Bayati Shiraz', 'Baiaty Chiraz', 'Pavel Maïsouradzé'],
    audioUrl: '/music/bayati-shiraz.mp3',
    credit: {
      source: 'https://commons.wikimedia.org/wiki/File:Baiaty_Chiraz_Rast_Pavel_2.ogg',
      license: 'Public Domain',
      licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/',
      edit: 'گزیدهٔ ۳۰ ثانیه‌ای با افزایش بلندی صدا',
    },
  },
];

export const SONGDLE_CANDIDATES = [
  ...withGenre(rap, 'rap'),
  ...withGenre(pop, 'pop'),
  ...withGenre(classics, 'classic'),
];
