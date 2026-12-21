export type RoutineStep = {
  id: string;
  minutes: string;
  title: string;
  summary: string;
  actions: string[];
  cue?: string;
};

export type ScriptBlock = {
  id: string;
  label: string;
  text: string;
  note?: string;
};

export type EventScript = {
  id: string;
  title: string;
  subtitle: string;
  format: string;
  opening: ScriptBlock[];
  between: ScriptBlock[];
  close: ScriptBlock[];
};

export const PREP_ROUTINE: {
  title: string;
  subtitle: string;
  steps: RoutineStep[];
  micCheck: string[];
  onMicRules: string[];
} = {
  title: "2-hour prep routine",
  subtitle: "Do this before tonight. Build breath, resonance, clarity, projection, and calm.",
  steps: [
    {
      id: "breath",
      minutes: "3 min",
      title: "Breath",
      summary: "Speak on supported breath, not empty lungs.",
      actions: [
        "Hand on belly. Inhale through nose for 4 counts, exhale through mouth for 6.",
        "Do 5 rounds.",
        "Feel the belly rise on inhale and fall on exhale; keep shoulders quiet.",
      ],
      cue: "Speak on the exhale, not on empty lungs.",
    },
    {
      id: "resonance",
      minutes: "2 min",
      title: "Hum / lip trill",
      summary: "Warm resonance and reduce throat tension.",
      actions: [
        "Hum “mmm”, slide up and down gently.",
        "Then lip trill like a motorboat.",
        "Notice buzz in lips/nose — that’s resonance, not force.",
      ],
      cue: "If lips won’t trill, relax cheeks and use more steady airflow.",
    },
    {
      id: "articulation",
      minutes: "3 min",
      title: "Articulation",
      summary: "Make words crisp without sounding stiff.",
      actions: [
        "“Red leather, yellow leather.”",
        "“Unique New York.”",
        "“Proper copper coffee pot.”",
        "Exaggerate mouth movement, then return to natural speech.",
      ],
      cue: "Precision comes from lips, teeth, and tongue — not speed.",
    },
    {
      id: "projection",
      minutes: "3 min",
      title: "Projection ladder",
      summary: "Project with breath support, not shouting.",
      actions: [
        "Say your opening line to a chair 2m away.",
        "Say it again to the far wall.",
        "Keep the same easy voice; add breath and intention.",
      ],
      cue: "Aim your voice at the back wall. Same tone, more support.",
    },
    {
      id: "power-read",
      minutes: "5 min",
      title: "Power read",
      summary: "Lock pacing and clarity on tonight’s opening.",
      actions: [
        "Read today’s opening out loud twice.",
        "Mark / where you pause.",
        "Record on your phone once; listen for speed and mumbling.",
        "Fix one thing only: speed or volume.",
      ],
      cue: "Record once, fix one thing. Don’t chase perfection.",
    },
    {
      id: "body-reset",
      minutes: "2 min",
      title: "Body reset",
      summary: "Set a grounded, calm hosting posture.",
      actions: [
        "Feet shoulder-width, shoulders down, jaw loose.",
        "Water at room temp.",
        "No throat-clearing — sip water instead.",
      ],
      cue: "Still feet = stable voice. Smile before speaking.",
    },
  ],
  micCheck: [
    "Do a sound check before you start.",
    "Hold mic 4–6 inches from mouth, slightly below/angled up.",
    "Don’t cover the grill. Don’t wave it.",
    "If you step back, bring mic with you.",
  ],
  onMicRules: [
    "Slow down names/numbers.",
    "Pause after key lines.",
    "Aim your voice at the back wall.",
    "Energy = 2 levels above the room, not 10.",
  ],
};

export const EVENTS: EventScript[] = [
  {
    id: "today",
    title: "Founder Connects Pitch Night",
    subtitle: "3rd Edition, Nairobi — Today",
    format: "10 founders, 60 seconds, 1 ask. Room scores 1–10. Winner = Founder of the Night (3 months Residency free). Top 3 get exposure to 5,000+ founders, investors, operators via newsletter.",
    opening: [
      {
        id: "today-open",
        label: "Opening script",
        text: `Good evening, Nairobi! / Welcome to Founder Connects Pitch Night — our third edition here in Nairobi.

I’m George Karani, your host tonight. If this is your first time in the room, welcome. If you’ve been here before — you know the drill: good people, bold ideas, and founders brave enough to put 60 seconds on the clock.

We are Founder Connects. Our pitch nights are live in six cities: Dubai, Abu Dhabi, Nairobi, Kuala Lumpur, Karachi, and Riyadh. Every month, we randomly select 10 tech founders to take this stage. Tonight, 10 founders get 60 seconds and one ask.

Your job is simple: listen, score, and vote. Scan the QR code, rate every pitch from 1 to 10 — 10 being the best. The winner becomes Founder of the Night and gets 3 months of Founder Connects Residency, free. The top 3 also get exposure across 5,000+ founders, investors, and operators through our newsletter.

One thing I’ll ask: some of these founders are pitching early in their journey. Don’t just judge the polish — judge the opportunity. A rough pitch can hide a great company.

Alright. Let’s meet the builders. First up — Founder name, Startup. Sixty seconds. Your time starts now.`,
        note: "Mark / as a pause. Slow down names, numbers, and the ask.",
      },
    ],
    between: [
      {
        id: "today-after",
        label: "After pitch",
        text: "Thank you, Name. Quick reminder — score that pitch on the QR code, 1 to 10. / Next up: Founder, building Startup. 60 seconds — go.",
      },
      {
        id: "today-over",
        label: "If running over",
        text: "That’s time — land it with your one ask.",
        note: "Say it warmly, firmly. Smile, keep pace steady.",
      },
      {
        id: "today-tech",
        label: "If mic/tech issue",
        text: "Quick dramatic pause by the tech gods — we’ll keep moving.",
      },
    ],
    close: [
      {
        id: "today-close",
        label: "Close",
        text: `That’s all 10. Big applause for every founder who stepped up tonight.

Get your final votes in now — 1 to 10 for every pitch. pause 30–60 sec  

Tonight’s Founder of the Night is… Name/Startup! Congratulations — you’ve earned 3 months of Founder Connects Residency.

And our top 3 are… 1, 2, 3. You’ll get exposure across our 5,000+ founder, investor, and operator network through the Founder Connects newsletter.

Thank you for showing up, voting, and backing builders. Grab a drink, meet a founder, and don’t leave without one good conversation. Good night, Nairobi.`,
      },
    ],
  },
  {
    id: "tomorrow",
    title: "Latitude59xKenya Pitch Stage",
    subtitle: "Tomorrow — 11:30–12:00",
    format: "10 founders, 2 min pitch + 1 quick audience question + transition. Room votes top 3. Bigger stage in Nairobi partnership with Latitude59.",
    opening: [
      {
        id: "tomorrow-open",
        label: "Opening script",
        text: `Good morning, Latitude59! I’m George Karani — Nairobi host for Founder Connects, and City Lead for Startup Grind Kabarak.

We are Founder Connects. Our pitch nights run monthly in six cities: Dubai, Abu Dhabi, Nairobi, Kuala Lumpur, Karachi, and Riyadh. In each city, we select 10 tech founders to pitch on our stage, and the room votes for the top 3 every month.

Those top founders get curated further for bigger stages in each city. Here in Nairobi, that bigger stage is Latitude59 — so a big thank you to Latitude59 for partnering with us and giving these founders a platform that truly matters.

The founders you’ll hear today earned their spot through our Nairobi community. Now it’s your turn: watch closely, ask sharp questions, and vote for the winner. Founder Connects will give the top founders much bigger exposure across 5,000+ founders, investors, and operators through our newsletter.

Scan the QR code and rate every pitch from 1 to 10 — 10 is the best. And one small ask from me: some of these founders are early in their pitching journey. Judge the opportunity, not just the polish. Great companies don’t always start with perfect slides.

Format: 2 minutes pitch, 1 quick audience question, then we move. Let’s begin. First up — Founder Name, Startup. Two minutes. The stage is yours.`,
        note: "Polished from Rony’s draft. Keep it warm, clear, and unhurried.",
      },
    ],
    between: [
      {
        id: "tomorrow-intro",
        label: "Intro",
        text: "Next up — Founder, building Startup. Two minutes. Go.",
      },
      {
        id: "tomorrow-after",
        label: "After pitch",
        text: "Thank you, Name. One quick question from the audience?",
        note: "Wait 3 seconds. Count in your head; don’t rush the room.",
      },
      {
        id: "tomorrow-backup",
        label: "No question backup",
        text: "What’s the one thing you need right now — customers, capital, or the right intro?",
      },
      {
        id: "tomorrow-transition",
        label: "Transition",
        text: "Let’s keep momentum — Next Founder, you’re up.",
      },
      {
        id: "tomorrow-time",
        label: "Time cues",
        text: "1:45 “30 seconds.” / 2:00 “Time — land it there, thank you.”",
      },
    ],
    close: [
      {
        id: "tomorrow-close",
        label: "Close",
        text: `That’s 10 founders who chose courage over comfort. A round of applause, please.

Get your final votes in — QR code, 1 to 10 for every pitch. pause  

The top 3 startups are… names. Congratulations — and to every founder here: the pitch ends, but the conversation shouldn’t. If someone impressed you, go find them before you leave this room.

Thank you to Latitude59, Founder Connects, Startup Grind Kenya, and this incredible Nairobi ecosystem. I’m George Karani — enjoy the rest of Latitude59xKenya.`,
      },
    ],
  },
];

export const STAGE_PRESENCE = [
  {
    title: "Before you step up",
    points: [
      "Know your first 10 seconds cold. The opening is where nerves hit hardest; make it automatic.",
      "Check your posture in a reflection: feet planted, shoulders down, chin neutral, hands visible.",
      "Smile before the mic is live. It changes your tone and makes the room feel welcomed.",
      "Have water nearby at room temperature. Avoid throat-clearing; sip instead.",
    ],
  },
  {
    title: "How you look on stage",
    points: [
      "Plant your feet shoulder-width. Still feet signal confidence; pacing signals nerves.",
      "Keep hands purposeful. Rest them, gesture on key points, then return. Avoid fidgeting with mic, pockets, or notes.",
      "Make eye contact in arcs: left, center, right, back. Don’t scan too fast.",
      "Use the pause. After a key line, stop. Silence makes the room listen.",
    ],
  },
  {
    title: "How you sound",
    points: [
      "Slow down names, numbers, and asks. Those are the words people need to catch.",
      "Energy should be 2 levels above the room, not 10. Warm and clear beats hype.",
      "If you stumble: pause, breathe, continue. People remember recovery, not the stumble.",
      "End sentences down, not up. Upward inflection makes statements sound like questions.",
    ],
  },
  {
    title: "Hosting a gathering",
    points: [
      "Make the room feel seen: welcome first-timers, acknowledge returners, name the community.",
      "Be the calmest person when tech fails. A light line buys you time and keeps trust.",
      "Keep transitions short. Your job is to move energy forward, not hold the spotlight.",
      "Give founders dignity. Applaud effort, enforce time warmly, and make every person feel respected.",
    ],
  },
];

export const ARTICULATION = {
  quote: "The limits of my language mean the limits of my world.",
  quoteBy: "Ludwig Wittgenstein, Tractatus Logico-Philosophicus, 5.6",
  intro:
    "Being articulate is not about big words. It is clear thinking, made audible.",
  principles: [
    {
      title: "Know your point",
      detail:
        "Cato’s rule: grasp the subject, and the words will follow. Before you speak, know the one thing you want the room to remember.",
      source: "Cato the Elder, “Rem tene, verba sequentur” (via Julius Victor, Ars Rhetorica)",
    },
    {
      title: "Give it a spine",
      detail:
        "Use Point, Reason, Example, Point. State the claim, explain why, make it concrete, then land the claim again.",
      source: "Classical rhetorical structure",
    },
    {
      title: "Clarity comes first",
      detail:
        "Choose ordinary words with extraordinary precision. If a simpler word carries the meaning, use it.",
      source: "Aristotle, Rhetoric, Book III, ch. 2",
    },
    {
      title: "Say less",
      detail:
        "Cut filler, hedges, and throat-clearing. If a sentence works without a word, remove the word.",
      source: "Blaise Pascal, Lettres provinciales, Letter 16 (1657)",
    },
    {
      title: "Use silence",
      detail:
        "A pause is not a mistake. It gives weight to what you just said and space for what comes next.",
      source: "Practice principle",
    },
    {
      title: "Slow down",
      detail:
        "Speed hides meaning. Slow down on names, numbers, asks, and important lines. Let the room catch up.",
      source: "Practice principle",
    },
    {
      title: "Grow your vocabulary",
      detail:
        "Read, collect precise words, and learn their edges. A larger vocabulary gives you finer control over thought.",
      source: "Wittgenstein’s insight applied to practice",
    },
    {
      title: "Listen first",
      detail:
        "Listen with the intent to understand, not to reload. Good speaking starts with accurate hearing.",
      source: "Zeno of Citium, in Diogenes Laertius, Lives 7.23",
    },
    {
      title: "Think before you speak",
      detail:
        "Take a breath before answering. A short pause to choose the right word sounds confident, not slow.",
      source: "Seneca, Letters to Lucilius, 114",
    },
  ],
  thirtyDay: [
    "Days 1–5: Pick one daily topic. Speak for 60 seconds. Record it. Remove filler words.",
    "Days 6–10: Practice Point, Reason, Example, Point on everyday explanations.",
    "Days 11–15: Read aloud 5 minutes daily. Mark pauses and stress key words.",
    "Days 16–20: Learn 3 useful words/day and use each in a sentence out loud.",
    "Days 21–25: In conversations, pause before responding. Answer the question asked.",
    "Days 26–30: Deliver a 2-minute talk daily. Aim for clarity, calm pace, and clean endings.",
  ],
  sources: [
    "Ludwig Wittgenstein, Tractatus Logico-Philosophicus, 5.6",
    "Cato the Elder, “Rem tene, verba sequentur” (preserved by Julius Victor, Ars Rhetorica)",
    "Aristotle, Rhetoric, Book III, ch. 2",
    "Blaise Pascal, Lettres provinciales, Letter 16 (1657)",
    "Zeno of Citium, in Diogenes Laertius, Lives of the Eminent Philosophers 7.23",
    "Seneca, Letters to Lucilius, 114",
  ],
};

export const STAGE_FLEXIBILITY = {
  exercises: [
    {
      title: "Body + voice looseness (3 min)",
      points: [
        "Shake out: 20s shake hands/shoulders/jaw, 20s roll shoulders back, 20s loosen knees. Tension kills timing.",
        "Breath + sound: inhale 4, exhale 6, speak one line on the exhale. Then hum/lip trill up-down for 30s.",
        "Face/voice range: say “Welcome to Founder Connects” three ways — warm, curious, celebratory. Same words, different intention.",
      ],
    },
    {
      title: "Sentence delivery drill (4 min)",
      points: [
        "Pick one script line. Read it 3 times: slow/clear, with pauses, then natural.",
        "One idea per sentence. Land the last word — don’t fade out.",
        "Drop endings down for confidence; lift up only for real questions.",
        "Chunk it: short phrases. Mark / where the room should absorb.",
      ],
    },
    {
      title: "Stage flexibility / improv drill (4 min)",
      points: [
        "“Yes, and…” pivots: practice disruptions (mic off, founder over time, no audience question). Respond in one calm sentence, then move on.",
        "Three-beat recovery: if you stumble — pause, breathe, continue. Don’t apologize twice.",
        "Room scan: look left-center-right-back while finishing a sentence. Present, not scripted.",
      ],
    },
  ],
  jokeRules: [
    "Keep it safe: punch up at situations, never down at founders, audience, accents, gender, or appearance. Self-deprecating-light is safest.",
    "Setup is plain: say the setup clearly and simply. No rush.",
    "Pause before punchline: the pause is the drumroll. Half a beat is enough.",
    "Commit, then release: deliver the punchline cleanly, smile, let the room react. Don’t explain it.",
    "If it doesn’t land: move on immediately. Best recovery is the next line with confidence.",
    "Host rule: a joke should buy warmth or time, then return attention to founders.",
  ],
  lines: [
    {
      event: "Today — Founder Connects",
      items: [
        {
          label: "Opener warmth",
          line: "Sixty seconds, one ask — the most honest relationship status in Nairobi tech.",
          delivery: "Warm smile, small pause after punchline, then move on.",
        },
        {
          label: "After a great pitch",
          line: "Okay, judges, breathe… and then score that on the QR code, 1 to 10.",
          delivery: "Playful, light. Keep it moving to the score reminder.",
        },
        {
          label: "Tech glitch",
          line: "Quick dramatic pause by the tech gods — we’ll keep moving.",
          delivery: "Deadpan for a beat, smile, transition calmly.",
        },
        {
          label: "Founder runs long",
          line: "I love the passion — and I love the timer. Land it with your one ask.",
          delivery: "Warm, firm. Smile on first clause, clear on the ask.",
        },
      ],
    },
    {
      event: "Tomorrow — Latitude59xKenya",
      items: [
        {
          label: "Timer line",
          line: "Two minutes, one question, zero mercy from the timer — but lots of love from the room.",
          delivery: "Light emphasis on “zero mercy”, warm on “lots of love”.",
        },
        {
          label: "No audience question",
          line: "No questions? That’s either a perfect pitch or a very polite room.",
          delivery: "Pause after line. Then: “Let’s go with perfect pitch.” Use backup question.",
        },
        {
          label: "Momentum transition",
          line: "Let’s keep the momentum — founders are brave, timers are honest.",
          delivery: "Quick, upbeat, move straight to next founder.",
        },
      ],
    },
  ],
};