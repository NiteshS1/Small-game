/**
 * ✏️  EDIT THIS FILE to make the game yours.
 *
 * Everything she reads in the game comes from here: the story, what every
 * animal says, the quiz, the riddle and your letters.
 *
 *  • {her} is replaced with herName, {me} with yourName.
 *  • Photos: drop images into /public/photos and use "/photos/file.jpg".
 *  • Music: drop an mp3 into /public and set `music` to "/our-song.mp3".
 */

export type LoveLetter = {
  title: string
  /** Use blank lines for new paragraphs. */
  body: string
  photo?: string
  caption?: string
}

export type NpcId = 'pip' | 'mitthu' | 'mochi' | 'quack' | 'biscuit' | 'hoot' | 'nova' | 'bao' | 'waddles'

export const config = {
  herName: 'Sunshine',
  yourName: 'Your favourite person',
  music: '',

  intro: {
    greeting: 'Hi',
    /** Storybook pages shown before the game starts */
    pages: [
      'Ek raat, I wrote you eight love letters. Har ek mein kuch aisa tha jo main tumse kehna chahta tha.',
      "Phir aasmaan mein ek naughty sa toofan aaya, and whoosh! Saari chitthiyan udd ke sky islands pe bikhar gayi.",
      'Lekin wahan rehne wale kuch bahut pyaare dost unhe sambhaal ke rakhe hue hain. Unki thodi madad karogi?',
    ],
    button: 'Chalo, letters dhoondhte hain',
    next: 'Aage',
  },

  /** Island names + the hint she sees the first time she arrives */
  islands: {
    hub: { name: 'Home', hint: 'Pip the postman is waiting near the gift. Go say hi!' },
    grove: { name: 'Blossom Grove', hint: 'Shh… kuch chhote chhote kaan jhaadiyon mein se jhaank rahe hain.' },
    lake: { name: 'Moon Lake', hint: 'Captain Quack is on the dock, looking very serious about fish.' },
    meadow: { name: 'Sleepy Meadow', hint: 'Itni shanti. Someone is fast asleep here.' },
    lanterns: { name: 'Lantern Garden', hint: 'Four dark lanterns, and an owl who loves riddles.' },
    stars: { name: 'Star Lookout', hint: 'The closest island to the stars.' },
    melody: { name: 'Melody Cove', hint: 'Suno… the lily pads are humming.' },
    cookie: { name: 'Cookie Cliff', hint: 'Yahan ki hawa mein chocolate ki khushboo hai.' },
  },

  /** Who's who. `color` is used for their name tag in dialogue. */
  characters: {
    pip: { name: 'Pip', title: 'the fox postman', color: '#ff9a5c' },
    mitthu: { name: 'Mitthu', title: 'the know-it-all parrot', color: '#4fbf73' },
    mochi: { name: 'Mochi', title: 'the bunny mom', color: '#f7a8c4' },
    quack: { name: 'Captain Quack', title: 'the fishing duck', color: '#f2c14e' },
    biscuit: { name: 'Biscuit', title: 'the sleepy cat', color: '#f2a65a' },
    hoot: { name: 'Professor Hoot', title: 'the riddle owl', color: '#a98bd6' },
    nova: { name: 'Nova', title: 'the stargazing raccoon', color: '#8fa3c9' },
    bao: { name: 'Bao', title: 'the singing frog', color: '#6dbf6a' },
    waddles: { name: 'Mrs. Waddles', title: 'the penguin baker', color: '#6fc3df' },
  } satisfies Record<NpcId, { name: string; title: string; color: string }>,

  /**
   * Dialogue. Each NPC has lines for every step of their little quest.
   * A line is either plain text (the NPC speaks) or { you: '...' } for her reply.
   */
  dialogue: {
    pip: {
      first: [
        'Arre! Finally! Tum aa gayi, {her}! Main Pip hoon, is aasmaan ka official postman. 🦊',
        "Kal raat ek toofan aaya and {me}'s eight love letters udd gaye. Mera career khatre mein hai!",
        'Achhi khabar: har island pe ek dost ne ek letter sambhaal ke rakha hai.',
        'Buri khabar: koi bhi free mein nahi dega. Sabko thodi si help chahiye. 😅',
        { you: 'Theek hai Pip, main dhoondh lungi.' },
        'Yay! Mitthu yahin hai, start with him. Aur yeh gift box? Sirf tab khulega jab saare 8 letters mil jaayenge.',
        "Bridges pe signs hain, aur meri notebook mein sabke kaam likhe hain (top right corner). All the best!",
      ],
      progress: ['{left} letters aur baaki hain! Tum toh mujhse bhi fast ho. Notebook check karti rehna.'],
      done: [
        'SAARE 8?! {her}, tum legend ho! 🥹',
        "Ab bas ek cheez baaki hai… woh gift box. {me} ne kaha tha it's only for you.",
        'Jao, kholo. Main yahan se dekhunga. (Main ro nahi raha, aankh mein star dust chala gaya.)',
      ],
    },
    mitthu: {
      first: [
        'Mitthu bolega! Mitthu bolega! Haan main hi Mitthu hoon. 🦜',
        'Mere paas ek letter hai. Lekin pehle ek quiz: dekhte hain tum {me} ko kitna jaanti ho!',
        { you: 'Bring it on, Mitthu.' },
      ],
      retry: ['Quiz phir se? Mitthu ready hai!'],
      reward: ['Waah! Full marks! Mitthu impressed hua. Yeh lo tumhara letter. 💌'],
      after: ['Mitthu bolega: tum dono ki jodi ekdum first class hai!'],
    },
    mochi: {
      first: [
        'Oh thank goodness, ek bada insaan! Main Mochi hoon. 🐰',
        'Mere teen bachche hide-and-seek khel rahe the, aur ab mil hi nahi rahe. Jhaadiyon mein chhupe honge.',
        'Unhe dhoondh do please? Unki maa ka dil ghabra raha hai. Waise mere paas ek letter bhi hai…',
        { you: 'Don’t worry Mochi, main dhoondh lungi.' },
      ],
      waiting: ['Abhi {found} of 3 mile hain. Jhaadiyon ko hilaa ke dekho!'],
      reward: [
        'Mere teeno bachche! Thank you thank you thank you! 🥕',
        'Yeh letter toofan mein mere ghar ke andar aa gira tha. Yeh tumhara hai.',
      ],
      after: ['Bachche keh rahe hain ki tum best hide-and-seek player ho.'],
    },
    quack: {
      first: [
        'Ahoy! Captain Quack reporting. 🦆',
        'Mujhe ek bottle mili jisme ek letter tha, aur maine use apni fishing box mein rakh diya. Safe hai.',
        'Lekin aaj ek bhi machhli nahi pakdi. Captain ki izzat ka sawaal hai!',
        'Teen machhli pakadne mein help karo, letter tumhara.',
        { you: 'Fishing? Main try karti hoon!' },
      ],
      retry: ['Ek aur try? Machhliyan intezaar kar rahi hain.'],
      reward: [
        'Teen machhli! Tum toh natural ho!',
        'Ek deal is a deal. Yeh raha letter. Aur ek machhli bhi rakh lo, kisi bhooke dost ke kaam aayegi. 🐟',
      ],
      after: ['Kabhi bhi fishing karni ho, Captain Quack hazir hai.'],
    },
    biscuit: {
      sleeping: [
        'Zzz… mrrr… zzz… 🐱',
        '(Biscuit ek letter ke upar so rahi hai. Hilaane par bhi nahi uthi.)',
        '(Shayad kuch tasty sunghaane se uthegi? Machhli jaisa kuch?)',
      ],
      reward: [
        '*sniff sniff* …MACHHLI?! 😻',
        "Mrrp! Thank you, hooman. Main toh bas is letter ko garam rakh rahi thi. Promise.",
        'Lo, tumhara hai. Ab main machhli ke saath doosri naap lungi.',
      ],
      after: ['Zzz… (Biscuit is very full and very happy.)'],
    },
    hoot: {
      first: [
        'Hoo-hoo! Professor Hoot here. 🦉',
        'Toofan ne mere chaar lanterns bujha diye, aur letter us chest mein band hai.',
        'Chest tabhi khulega jab lanterns sahi order mein jalenge. Yeh rahi meri paheli:',
      ],
      riddle: [
        '“Pehle woh rang jo tumhare gaalon pe aata hai jab {me} tumhe tease karta hai.',
        'Phir woh jo raat ko chaand ke saath chamakta hai, sone jaisa.',
        'Phir woh jo samundar jaisa hai, jaise tumhari baatein: gehri aur shaant.',
        'Aur aakhri mein, lavender, jaise humari favourite shaam ka aasmaan.”',
      ],
      wrong: ['Hoo-hoo, galat order! Lanterns phir se bujh gaye. Paheli dobara suno?'],
      reward: ['Brilliant! The chest is open. Woh letter tumhara hai, young lady.'],
      after: ['Paheliyan solve karne ka talent hai tum mein. Hoo!'],
    },
    nova: {
      first: [
        'Psst. Main Nova hoon. Main raat bhar taare ginti hoon. 🦝',
        'Toofan ne ek letter mere telescope ke paas giraya. Uspe likha tha: "Look up."',
        'Telescope se dekho: ek constellation hai jo adhoori hai. Usse connect kar do, I think that unlocks something.',
      ],
      retry: ['Telescope tayaar hai. Taare tumhara intezaar kar rahe hain.'],
      reward: ['Ek dil! Bilkul jaise maine socha tha. Letter tumhara hai. ✨'],
      after: ['Aaj ka aasmaan tumhare naam.'],
    },
    bao: {
      first: [
        'Ribbit! Main Bao hoon, Melody Cove ka singer. 🐸',
        'Mere lily pads gaate hain! Lekin toofan ke baad main apni hi tune bhool gaya.',
        'Main sunaata hoon, tum wapas bajaana. Teen rounds. Ready?',
        { you: 'Ready! Sur mein rehna Bao.' },
      ],
      retry: ['Ek aur baar? Mere lily pads garam ho chuke hain.'],
      reward: ['Wah wah! Tum toh rockstar ho! Lo, yeh letter tumhare liye. 🎶'],
      after: ['Kabhi duet karte hain? Ribbit.'],
    },
    waddles: {
      first: [
        'Oh hello dear! Mrs. Waddles, Cookie Cliff ki baker. 🐧',
        'Toofan ne meri cookie tray ulta di aur saari cookies mix ho gayi.',
        'Matching pairs dhoondhne mein madad karogi? Letter meri recipe book mein safe hai.',
        { you: 'Cookies? Main toh hamesha ready hoon.' },
      ],
      retry: ['Tray phir se lagaun, dear?'],
      reward: ['Perfect pairs! Bilkul tum dono jaise. Yeh letter tumhara, aur ek cookie bhi. 🍪'],
      after: ['Kabhi bhi aana dear, oven hamesha garam hai.'],
    },
  },

  /** Mitthu's quiz. Put the real answers in `answer` (index into options). */
  quiz: {
    title: "Mitthu's Love Quiz",
    questions: [
      {
        q: '{me} ka favourite khaana kya hai?',
        options: ['Pizza', 'Biryani', 'Maggi at 2am', 'Jo tum banao'],
        answer: 3,
      },
      {
        q: 'Humari pehli baat kahan hui thi?',
        options: ['College mein', 'Online', 'Ek dost ke through', 'Kismat se'],
        answer: 0,
      },
      {
        q: '{me} tumhe sabse zyada kab miss karta hai?',
        options: ['Subah', 'Raat ko', 'Khaana khaate waqt', 'Hamesha'],
        answer: 3,
      },
      {
        q: 'Tumhari kaunsi aadat {me} ko sabse cute lagti hai?',
        options: ['Tumhari hasi', 'Gussa karte waqt naak', 'Sote waqt baatein', 'Sab kuch'],
        answer: 3,
      },
    ],
    wrong: ['Mitthu bolega: galat! Phir se socho 🙈', 'Arre nahi! {me} naraz ho jaayega. Try again!', 'Hmm… Mitthu ko doubt hai. Ek aur try?'],
    right: ['Sahi jawaab! 🎉', 'Bilkul sahi!', 'Waah, ekdum correct!'],
  },

  /** Lantern colours in the order Hoot's riddle describes. */
  lanternOrder: ['pink', 'gold', 'blue', 'lavender'] as const,

  /** Eight letters, one per friend, in this order:
   *  Mitthu · Mochi · Quack · Biscuit · Hoot · Nova · Bao · Waddles */
  letters: [
    {
      title: 'Letter one: the first hello',
      body: "The first time I saw you, I forgot what I was about to say. I still do that. You just haven't noticed because I pretend I was thinking.\n\nPata nahi tha ek hello itna important ho jaayega.",
      photo: '',
      caption: '',
    },
    {
      title: 'Letter two: your laugh',
      body: "Your laugh starts small and then takes over your whole face. I've been collecting them.\n\nMere paas ab ek poori collection hai, aur main aur chahta hoon.",
      photo: '',
      caption: '',
    },
    {
      title: 'Letter three: the little things',
      body: 'The way you text "hmm" when you\'re thinking. The way you steal my fries and then say you\'re not hungry.\n\nI notice all of it. I love all of it.',
      photo: '',
      caption: '',
    },
    {
      title: 'Letter four: quiet days',
      body: 'I love the quiet with you. The lazy afternoons where we do nothing and it still feels like the best day of the week.\n\nTumhare saath boring bhi special lagta hai.',
      photo: '',
      caption: '',
    },
    {
      title: 'Letter five: things I want to do with you',
      body: "• watch the sunrise (snacks meri taraf se)\n• get lost in a new city\n• cook something terrible and eat it anyway\n• all the boring Sundays too, especially those",
      photo: '',
      caption: '',
    },
    {
      title: 'Letter six: look up',
      body: "I've looked at a lot of skies. None of them made sense until you were standing under them with me.\n\nTum mera favourite taara ho. Cheesy hai, par sach hai.",
      photo: '',
      caption: '',
    },
    {
      title: 'Letter seven: our song',
      body: "Every song I like now somehow sounds like you. Gaana koi bhi ho, chehra tumhara hi aata hai.\n\nYou're the tune stuck in my head and I never want it out.",
      photo: '',
      caption: '',
    },
    {
      title: 'Letter eight: the last one',
      body: "Okay, this is the last letter. I'm a little nervous.\n\nThere's a gift on the home island that I made just for you. Go open it. I'll be right there.",
      photo: '',
      caption: '',
    },
  ] satisfies LoveLetter[],

  /** Pip's notebook: one line per friend, shown as a quest log. */
  journal: {
    title: "Pip's notebook",
    tasks: {
      mitthu: "Mitthu's love quiz (Home)",
      mochi: "Find Mochi's 3 babies (Blossom Grove)",
      quack: 'Catch 3 fish with Captain Quack (Moon Lake)',
      biscuit: 'Wake up Biscuit with a treat (Sleepy Meadow)',
      hoot: "Solve Hoot's lantern riddle (Lantern Garden)",
      nova: 'Finish the constellation (Star Lookout)',
      bao: "Repeat Bao's song (Melody Cove)",
      waddles: "Match Mrs. Waddles' cookies (Cookie Cliff)",
    },
  },

  /** What she reads when she pokes at things that hold no letter */
  decoys: {
    mailbox: 'Mailbox khaali hai. Saari chitthiyan toofan le gaya.',
    rock: 'Bas ek pathar. Bahut cute pathar, though.',
    bush: 'Sirf patte. Koi bunny nahi.',
    sign: 'Sign pe likha hai: "Har bridge kahin pyaari jagah le jaata hai."',
    well: 'Tumne "Hello?" kaha. Echo aaya: "Hello, cutie."',
    boat: 'Ek chhoti si naav. Yeh baad ke liye hai, jab sirf hum do honge.',
    bench: 'Thodi der baith ke view dekha. View achha hai, par tumhare bina adhoora.',
    oven: 'Oven se garam garam cookies ki khushboo aa rahi hai. 🤤',
    mushroom: 'Ek glowing mushroom. Isse mat khaana.',
  },

  hud: {
    lockedGift: 'Gift band hai. Pehle saare letters dhoondho',
    allFound: 'Saare letters mil gaye! Gift kholo, Home island pe',
    controls: 'Walk with WASD or the arrow keys, E to talk. On a phone, just tap.',
  },

  starGame: { title: 'Taaron ko order mein jodo', done: 'Ek dil. Obviously.' },
  fishing: { title: 'Jab machhli green zone mein ho, tab pakdo!', button: 'Pakdo!', caught: 'Pakdi!', missed: 'Oops, bhaag gayi!' },
  melody: { title: 'Bao ki tune suno, phir bajao', listen: 'Suno…', yourTurn: 'Ab tumhari baari', oops: 'Croak! Galat sur. Phir se suno.' },
  memory: { title: 'Same cookies ke pairs dhoondho' },

  question: {
    title: 'Will you be my girlfriend?',
    yes: 'Haan! 💖',
    noTexts: [
      'Nahi',
      'Pakka?',
      'Soch lo ek baar 🥺',
      'Pretty please?',
      'Main chai bana dunga',
      'Mitthu ro dega',
      'Biscuit naraz ho jaayegi',
      'Yeh button thak gaya hai',
      'Okay fine, haan 💗',
    ],
  },

  yes: {
    title: 'Tumne haan keh diya!',
    message:
      "You just made me the happiest person on every one of these islands. Pip, Mitthu, Mochi, Quack, Biscuit, Hoot, Nova, Bao and Mrs. Waddles all knew. Ab bas tumhe pata chala. 💞",
    photo: '',
    replay: 'Islands phir se ghoomein',
  },
}

/** Replace {her}/{me} and other {placeholders}. */
export function fill(text: string, vars: Record<string, string | number> = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => {
    if (k === 'her') return config.herName
    if (k === 'me') return config.yourName
    return k in vars ? String(vars[k]) : `{${k}}`
  })
}
