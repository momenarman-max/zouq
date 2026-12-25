// Each number indexes the owner's photos in filename order, starting at 1.
// The first colour and face are how a design hangs on the rail.
const collection = [
  {
    id: 'palm', price: 28, photos: { black: 6, white: 5 },
    ar: ['غروب النخيل', 'آخر خيط من ضوء الشمس، بين نخلتين وبحر هادئ.', 'ينقسم الغروب على الصدر إلى مشهدين، وتطلّ نخلة صغيرة من خلف الياقة. نسّقها مع جينز فاتح واترك البرتقالي يحكي عن الصيف.'],
    en: ['Palm Sunset', 'The last ray of sun slips between two palms and a quiet sea.', 'Two panels on the front catch different moments of the same sunset. A small palm sits below the back collar. Pair it with light denim to let the orange glow.']
  },
  {
    id: 'wave', price: 26, photos: { white: 1, black: 3 },
    ar: ['الموجة الكبيرة', 'ثلاث نوافذ على موجة واحدة، وجبل ساكن في البعيد.', 'تتكسّر الموجة على حدود الطباعة كأنها تحاول الخروج من الإطار. وعلى الظهر يبقى الجبل وحده، هادئًا تحت الياقة.'],
    en: ['The Great Wave', 'Three windows onto a single wave and a mountain standing still.', 'The crest breaks across three frames on the chest. Turn it over and only the mountain remains, a small, quiet detail at the back of the neck.']
  },
  {
    id: 'starry', price: 32, photos: { black: 13, white: 16 },
    ar: ['ليلة مرصّعة بالنجوم', 'دوّامات فان غوخ الزرقاء، ونجوم تضيء طريق العودة.', 'تتنقّل العين بين أربعة مقاطع من سماء عام 1889، من السرو الداكن إلى وهج القمر. وعلى الظهر، مربّع صغير يحتفظ بقطعة من الليل.'],
    en: ['Starry Night', 'Van Gogh’s blue swirls and a few stars to light the way home.', 'Four details from the 1889 night sky take you from a dark cypress to the glow of the moon. A small square on the back keeps a little of that sky.']
  },
  {
    id: 'peace', price: 24, photos: { white: 15 }, back: true,
    ar: ['راحة البال', 'بين موعد وآخر، خذ نفسًا واترك الباقي ينتظر.', 'عبارة «الهدوء قبل الضغط» مطبوعة بحروف سوداء عريضة على الظهر، وتتكرّر بحجم أصغر عند القلب. ارتدِها مع بنطال واسع في يوم بلا مواعيد.'],
    en: ['Peace Over Pressure', 'Between plans, take a breath and let the rest wait.', 'The words sit quietly over the heart before taking up the whole back in bold black type. Wear it with loose trousers on a day you keep for yourself.']
  },
  {
    id: 'atelier', price: 25, photos: { black: 14, white: 9 }, back: true,
    ar: ['أتيليه ذوق', 'حرفان متداخلان على الصدر، وتوقيع ذوق على الظهر.', 'تبدأ الحكاية بحرفي Z وQ عند القلب، وتكتمل بالاسم كاملًا على الظهر وخطّ رفيع على الكم. قطعة هادئة تنسجم مع جاكيت مفتوح.'],
    en: ['ZOUQ Atelier', 'Two letters over the heart, a full signature on the back.', 'The Z and Q overlap at the chest. A fine mark runs along the sleeve, while the full name stretches across the back. Wear it under an open jacket.']
  },
  {
    id: 'faith', price: 24, photos: { white: 11, black: 17 }, back: true,
    ar: ['الإيمان أقوى', 'للخطوة الأولى، حتى لو بقي في القلب بعض الخوف.', 'عبارة «الإيمان فوق الخوف» في ثلاثة أسطر متقاربة. على الصدر تقرؤها كرسالة لنفسك، وعلى الظهر يقرؤها من يسير خلفك.'],
    en: ['Faith Over Fear', 'For the first step, even when your heart still races.', 'Three tightly stacked lines carry the same message at two scales. The small print is yours to read and the large one is for whoever walks behind you.']
  },
  {
    id: 'soft', price: 24, photos: { black: 12 }, back: true,
    ar: ['قوّة اللين', 'بإمكانك أن تكون رقيق القلب وثابت الخطوة.', 'للحروف الكريمية حواف مستديرة تليق بالرسالة. تظهر الكلمات بهدوء على الصدر، وتأخذ مساحتها كاملة على الظهر الأسود.'],
    en: ['Stay Soft, Stay Strong', 'A soft heart and a steady stride can go together.', 'Rounded cream letters echo the softness of the words. They sit in a small stack on the chest and spread out in four generous lines on the black back.']
  },
  {
    id: 'good', price: 24, photos: { white: 18 }, back: true,
    ar: ['على مهل', 'بعض الأشياء الجميلة تأخذ وقتها، مثلما تفعل أنت.', 'أربع كلمات بالأسود، لكلّ منها سطرها الخاص على الظهر. وعلى الصدر تذكير صغير بأنّ ما ينمو على مهل يستحق الانتظار.'],
    en: ['Good Things Take Time', 'Some good things find their own pace. So can you.', 'Four words in black, each given a line of its own across the back. The smaller chest print is a quiet reminder that slow growth is worth the wait.']
  },
  {
    id: 'city', price: 28, photos: { white: 2, black: 4 },
    ar: ['في عالمك', 'شوارع بعيدة ورسالة بنفسجية بخطّ اليد.', 'أربع لقطات عمودية تمشي بك من المدينة إلى حافة الماء. يمرّ بينها سؤال بخط بنفسجي، ويترك على الظهر أثرًا رفيعًا تحت الياقة.'],
    en: ['In Your World', 'Distant streets and a handwritten note in lilac.', 'Four narrow photographs lead from the city to the water. A handwritten question wraps around them, with a fine line of lilac just below the collar on the back.']
  },
  {
    id: 'timing', price: 24, photos: { black: 10 }, back: true,
    ar: ['ثق بالتوقيت', 'للبدايات موعدها، حتى تلك التي تتأخّر قليلًا.', 'تأخذ كلمات «ثق بالتوقيت» مساحة الظهر بحروف دافئة على الأسود. وفي الأمام تتقارب الكلمات الثلاث لتستقرّ فوق القلب.'],
    en: ['Trust the Timing', 'Every beginning has its hour, even the late ones.', 'Warm lettering fills the back of this black tee. On the front, the same three words gather into a small print just above the heart.']
  },
  {
    id: 'orbit', price: 30, photos: { white: 8, black: 7 }, back: true,
    alternate: { white: 19, black: 20 },
    ar: ['خارج المدار', 'على الصدر خوذة صغيرة، وعلى الظهر رحلة إلى القمر.', 'يتوسّط اسم ذوق صور رائد فضاء وكواكب بعيدة. جمعنا اللقطات على الظهر مثل صفحات من دفتر رحلة، وتركنا على الصدر شارة الطاقم.'],
    en: ['Space Division', 'A tiny helmet on the front and a moon mission on the back.', 'An astronaut and distant planets frame the ZOUQ name like photographs in a mission log. On the chest, a small helmet doubles as the crew badge.']
  }
];
// Flat garment measurements in cm, shared by the size guide and 360° fitting room.
const sizeChart = {
  XS: {width:48, length:66},
  S:  {width:51, length:68},
  M:  {width:54, length:70},
  L:  {width:57, length:72},
  XL: {width:60, length:74},
  XXL:{width:63, length:76}
}
const sizes = Object.keys(sizeChart)
const shots = ['22-22','22-27','22-30','22-32','22-34','22-36','22-38','22-40','22-42','22-44','22-46','22-48','22-51','22-53','22-54','22-57','22-59','23-01','23-02','23-04'];
const photoURL = n => 'assets/products/photo_2026-06-16_03-' + shots[n-1] + '.jpg';
