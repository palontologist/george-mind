export type CalibrationProfile = {
  createdAt: number;
  comfortableDb: number;
  projectDb: number;
  targetMinDb: number;
  targetMaxDb: number;
  tooQuietDb: number;
  tooLoudDb: number;
};

export type EloquenceScore = {
  overall: number;
  clarity: number;
  pacing: number;
  vocalControl: number;
  concision: number;
  confidence: number;
  notes: string[];
};

export type SessionScore = {
  id: string;
  createdAt: number;
  durationMs: number;
  speakingMs: number;
  avgDb: number;
  peakDb: number;
  timeInTargetPct: number;
  wpm: number;
  fillerCount: number;
  fillerRatePerMin: number;
  pauseCount: number;
  longPauseCount: number;
  pauseQuality: number; // 0-100
  scriptCompletion: number; // 0-100
  scriptLabel: string;
  transcript: string;
  eloquence: EloquenceScore;
  recommendations: string[];
  strengths: string[];
};

export type StoredState = {
  version: 1;
  calibration: CalibrationProfile | null;
  sessions: SessionScore[];
};

const STORAGE_KEY = "george-mind-coach-v1";

export function defaultCalibration(): CalibrationProfile {
  return {
    createdAt: Date.now(),
    comfortableDb: -28,
    projectDb: -20,
    targetMinDb: -32,
    targetMaxDb: -16,
    tooQuietDb: -38,
    tooLoudDb: -10,
  };
}

export function loadState(): StoredState {
  if (typeof window === "undefined") return { version: 1, calibration: null, sessions: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { version: 1, calibration: null, sessions: [] };
    const parsed = JSON.parse(raw) as StoredState;
    if (parsed?.version !== 1) return { version: 1, calibration: null, sessions: [] };
    return {
      version: 1,
      calibration: parsed.calibration ?? null,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return { version: 1, calibration: null, sessions: [] };
  }
}

export function saveState(state: StoredState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function buildCalibration(comfortableSamples: number[], projectSamples: number[]): CalibrationProfile {
  const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : -28;
  const comfortableDb = avg(comfortableSamples);
  const projectDb = Math.max(avg(projectSamples), comfortableDb + 2);
  const targetMinDb = comfortableDb - 4;
  const targetMaxDb = projectDb + 2;
  const tooQuietDb = comfortableDb - 8;
  const tooLoudDb = Math.max(projectDb + 6, -10);
  return {
    createdAt: Date.now(),
    comfortableDb,
    projectDb,
    targetMinDb,
    targetMaxDb,
    tooQuietDb,
    tooLoudDb,
  };
}

function normalizeWords(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function scriptCompletionPct(transcript: string, script: string) {
  const t = new Set(normalizeWords(transcript));
  const s = normalizeWords(script);
  if (!s.length) return 100;
  const uniqueScript = Array.from(new Set(s));
  let hit = 0;
  for (const w of uniqueScript) if (t.has(w)) hit++;
  return Math.round((hit / uniqueScript.length) * 100);
}

export function scriptKeyMisses(transcript: string, script: string) {
  const t = normalizeWords(transcript).join(" ");
  const candidates: string[] = [];
  const nameLike = script.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}\b/g) || [];
  for (const n of nameLike) {
    if (["Founder", "Startup", "Nairobi", "Latitude59", "Founder Connects", "Startup Grind", "Kabarak", "Kenya", "Good", "Thank", "Next", "The", "Quick", "Tonight", "Congratulations"].includes(n)) continue;
    candidates.push(n);
  }
  const numbers = script.match(/\b\d[\d,.:+-]*\b/g) || [];
  const asks = script.match(/\b(one ask|QR code|1 to 10|60 seconds|2 minutes|30 seconds|top 3|Founder of the Night|Residency|newsletter)\b/gi) || [];
  const all = Array.from(new Set([...candidates, ...numbers, ...asks])).slice(0, 12);
  const misses = all.filter((k) => !t.includes(k.toLowerCase().replace(/[^a-z0-9\s']/g, " ").trim()));
  return misses.slice(0, 6);
}

export function computePauseQuality(pauseCount: number, longPauseCount: number, speakingMs: number) {
  const minutes = Math.max(speakingMs / 60000, 0.2);
  const pausesPerMin = pauseCount / minutes;
  let score = 70;
  if (pausesPerMin >= 4 && pausesPerMin <= 14) score += 20;
  else if (pausesPerMin < 2) score -= 15;
  else if (pausesPerMin > 20) score -= 10;
  score -= longPauseCount * 8;
  return Math.max(0, Math.min(100, Math.round(score)));
}

const HEDGES = ["maybe", "kind of", "sort of", "i think", "probably", "just", "a bit", "somewhat"];

export function computeEloquence(input: {
  transcript: string;
  wpm: number;
  fillerRatePerMin: number;
  pauseQuality: number;
  timeInTargetPct: number;
  avgDb: number;
  scriptCompletion: number;
  calibration: CalibrationProfile | null;
}): EloquenceScore {
  const text = input.transcript.trim();
  const words = normalizeWords(text);
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const avgSentenceWords = sentences.length ? words.length / sentences.length : words.length;
  const longSentences = sentences.filter((s) => normalizeWords(s).length > 28).length;
  const lower = ` ${text.toLowerCase()} `;

  let hedgeCount = 0;
  for (const h of HEDGES) {
    const re = new RegExp(`\\b${h.replace(/\s+/g, "\\s+")}\\b`, "g");
    hedgeCount += (lower.match(re) || []).length;
  }

  const repeatedStarts = (() => {
    const starts = sentences.map((s) => normalizeWords(s).slice(0, 2).join(" ")).filter(Boolean);
    const counts = new Map<string, number>();
    for (const s of starts) counts.set(s, (counts.get(s) || 0) + 1);
    return Array.from(counts.values()).filter((c) => c > 1).reduce((a, b) => a + (b - 1), 0);
  })();

  const clarity = Math.max(0, Math.min(100, Math.round(
    78
    - Math.max(0, avgSentenceWords - 18) * 1.8
    - longSentences * 6
    - repeatedStarts * 4
    + Math.min(12, input.scriptCompletion * 0.12)
  )));

  const pacing = Math.max(0, Math.min(100, Math.round(
    85
    - Math.abs(input.wpm - 135) * 0.9
    + (input.pauseQuality - 70) * 0.35
  )));

  const cal = input.calibration ?? defaultCalibration();
  const loudnessCenter = (cal.targetMinDb + cal.targetMaxDb) / 2;
  const vocalControl = Math.max(0, Math.min(100, Math.round(
    75
    + input.timeInTargetPct * 0.2
    - Math.abs(input.avgDb - loudnessCenter) * 1.2
  )));

  const concision = Math.max(0, Math.min(100, Math.round(
    88
    - input.fillerRatePerMin * 7
    - hedgeCount * 3
    - Math.max(0, words.length - 180) * 0.05
  )));

  const confidence = Math.max(0, Math.min(100, Math.round(
    72
    + (input.timeInTargetPct - 50) * 0.25
    + (input.pauseQuality - 60) * 0.2
    - input.fillerRatePerMin * 4
    - repeatedStarts * 3
  )));

  const overall = Math.round((clarity * 0.24 + pacing * 0.2 + vocalControl * 0.2 + concision * 0.18 + confidence * 0.18));

  const notes: string[] = [];
  if (clarity < 65) notes.push("Clarity: shorten sentences and land one idea at a time.");
  if (pacing < 65) notes.push("Pacing: aim for 120–150 wpm and add deliberate pauses.");
  if (vocalControl < 65) notes.push("Vocal control: stay in your calibrated target volume zone.");
  if (concision < 65) notes.push("Concision: cut fillers and hedges; silence is stronger.");
  if (confidence < 65) notes.push("Confidence: finish sentences down and reduce restart phrases.");
  if (!notes.length) notes.push("Eloquence is strong: clear, paced, and controlled.");

  return { overall, clarity, pacing, vocalControl, concision, confidence, notes: notes.slice(0, 3) };
}

export function getRecommendations(input: {
  calibration: CalibrationProfile | null;
  avgDb: number;
  peakDb: number;
  timeInTargetPct: number;
  wpm: number;
  fillerRatePerMin: number;
  pauseQuality: number;
  scriptCompletion: number;
  scriptMisses: string[];
}) {
  const recs: string[] = [];
  const strengths: string[] = [];
  const cal = input.calibration ?? defaultCalibration();

  if (input.avgDb < cal.tooQuietDb || input.timeInTargetPct < 45) {
    recs.push("Too quiet/unstable: do Breath (3 min) + Projection ladder (3 min). Speak on the exhale and aim at the back wall.");
  } else if (input.avgDb >= cal.targetMinDb) {
    strengths.push("Loudness is in a usable range.");
  }

  if (input.peakDb > cal.tooLoudDb) {
    recs.push("Peaking hot: ease off slightly or move mic 1–2 inches farther. Keep energy, reduce push.");
  }

  if (input.wpm > 155) {
    recs.push("Too fast: do Power read with marked pauses. Add a pause after key lines; slow down names, numbers, and asks.");
  } else if (input.wpm >= 120 && input.wpm <= 150) {
    strengths.push("Pace is clear and controlled.");
  }

  if (input.fillerRatePerMin >= 3) {
    recs.push("Many fillers: run a pause-replacement drill. Every time you feel ‘um/like/you know’, replace it with a silent beat.");
  } else if (input.fillerRatePerMin <= 1) {
    strengths.push("Filler control is strong.");
  }

  if (input.pauseQuality < 55) {
    recs.push("Pause quality needs work: mark / in your script and practice 1-beat pauses after key lines.");
  } else if (input.pauseQuality >= 75) {
    strengths.push("Pauses support clarity.");
  }

  if (input.scriptCompletion < 70) {
    recs.push("Script coverage is low: rehearse with teleprompter, then do one pass from memory for key lines only.");
  }
  if (input.scriptMisses.length) {
    recs.push(`Missed key script items: ${input.scriptMisses.join(", ")}. Slow down on names/numbers/asks.`);
  }
  if (input.scriptCompletion >= 85) strengths.push("Script coverage is strong.");

  if (!recs.length) recs.push("Strong session. Repeat once for consistency, then increase difficulty: stand, project farther, and handle one interruption drill.");
  return { recommendations: recs.slice(0, 5), strengths: strengths.slice(0, 4) };
}

export function computeStreak(sessions: SessionScore[]) {
  if (!sessions.length) return 0;
  const days = new Set(sessions.map((s) => new Date(s.createdAt).toDateString()));
  let streak = 0;
  const d = new Date();
  while (true) {
    const key = d.toDateString();
    if (!days.has(key)) break;
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}