"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildCalibration,
  computeEloquence,
  computePauseQuality,
  computeStreak,
  defaultCalibration,
  getRecommendations,
  loadState,
  saveState,
  scriptCompletionPct,
  scriptKeyMisses,
  type CalibrationProfile,
  type SessionScore,
  type StoredState,
} from "../../lib/coach/metrics";

type CoachStatus = "idle" | "requesting" | "listening" | "error";

type TranscriptLine = {
  id: string;
  text: string;
  final: boolean;
  timestamp: number;
};

type DeepgramAlternative = {
  transcript?: string;
  confidence?: number;
  words?: Array<{ word?: string; punctuated_word?: string }>;
};

type DeepgramMessage = {
  type?: string;
  is_final?: boolean;
  speech_final?: boolean;
  channel?: { alternatives?: DeepgramAlternative[] };
};

const FILLERS = [
  "um",
  "uh",
  "erm",
  "hmm",
  "like",
  "you know",
  "basically",
  "actually",
  "literally",
  "just",
  "so",
];

const TARGET_WPM_MIN = 120;
const TARGET_WPM_MAX = 150;

type GuidedStep = {
  id: string;
  title: string;
  prompt: string;
  say: string;
  durationSec?: number;
  action?: "none" | "calibrate" | "start-listening";
};

const GUIDED_STEPS: GuidedStep[] = [
  {
    id: "intro",
    title: "Welcome",
    prompt: "Welcome to your guided session. We’ll warm up, calibrate your voice, and practice your script.",
    say: "Welcome to your guided session. We will warm up, calibrate your voice, and then practice your script. I will guide you step by step.",
  },
  {
    id: "breath",
    title: "Breath",
    prompt: "Hand on belly. Inhale through your nose for 4 counts. Exhale through your mouth for 6. Speak on the exhale.",
    say: "Let’s start with breathing. Put one hand on your belly. Inhale through your nose for four counts. Exhale through your mouth for six. Speak on the exhale, not on empty lungs.",
    durationSec: 20,
  },
  {
    id: "hum",
    title: "Resonance",
    prompt: "Hum “mmm”, slide up and down. Then lip trill like a motorboat. Feel the buzz in lips and nose.",
    say: "Now warm your resonance. Hum mmm, and slide up and down. Then do a lip trill like a motorboat. Feel the buzz in your lips and nose.",
    durationSec: 20,
  },
  {
    id: "articulation",
    title: "Articulation",
    prompt: "Say clearly: “Red leather, yellow leather.” “Unique New York.” “Proper copper coffee pot.”",
    say: "Articulation drill. Say clearly: Red leather, yellow leather. Unique New York. Proper copper coffee pot. Exaggerate mouth movement, then return to natural speech.",
    durationSec: 25,
  },
  {
    id: "scoring",
    title: "How scoring works",
    prompt: "I’ll score loudness, pace, pauses, fillers, script coverage, and eloquence. Calibrate first for personal loudness targets.",
    say: "Here is how scoring works. I measure loudness, pace, pauses, filler words, script coverage, and eloquence. We will calibrate your comfortable voice and your back of room voice so targets are personal to you.",
  },
  {
    id: "calibrate",
    title: "Calibration",
    prompt: "Calibration: 20 seconds comfortable voice, then 10 seconds back-of-room voice. Read the line on screen when prompted.",
    say: "Now calibrate. For twenty seconds, speak in your comfortable voice. Then for ten seconds, project to the back of the room. I will tell you when to switch.",
    action: "calibrate",
  },
  {
    id: "practice-intro",
    title: "Live practice",
    prompt: "Read your selected script aloud. I’ll give live feedback on loudness, pace, pauses, fillers, and eloquence.",
    say: "Now live practice. Read the selected script on screen. I will give live feedback. If you need to, slow down, pause, and project to the back wall.",
    action: "start-listening",
  },
];

async function speakAgent(text: string): Promise<void> {
  if (typeof window === "undefined") return;
  const clean = text.trim();
  if (!clean) return;
  try {
    const res = await fetch("/api/deepgram/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: clean }),
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      await new Promise<void>((resolve) => {
        const audio = new Audio(url);
        audio.onended = () => { URL.revokeObjectURL(url); resolve(); };
        audio.onerror = () => { URL.revokeObjectURL(url); resolve(); };
        audio.play().catch(() => { URL.revokeObjectURL(url); resolve(); });
      });
      return;
    }
  } catch {}
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    await new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(clean);
      u.rate = 0.95;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    });
  }
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function rmsToDb(rms: number) {
  if (rms <= 0.00001) return -60;
  return 20 * Math.log10(rms);
}

function countWords(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function countFillers(text: string) {
  const lower = ` ${text.toLowerCase().replace(/[^\w\s']/g, " ")} `;
  let total = 0;
  for (const filler of FILLERS) {
    if (filler.includes(" ")) {
      const re = new RegExp(`\\b${filler.replace(/\s+/g, "\\s+")}\\b`, "g");
      total += (lower.match(re) || []).length;
    } else {
      const re = new RegExp(`\\b${filler}\\b`, "g");
      total += (lower.match(re) || []).length;
    }
  }
  return total;
}

function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

type SpeechRecognitionAlternativeLike = { transcript: string };
type SpeechRecognitionResultLike = { isFinal: boolean; 0: SpeechRecognitionAlternativeLike };
type SpeechRecognitionEventLike = { resultIndex: number; results: SpeechRecognitionResultLike[] };
type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

type Props = {
  practiceText: string;
  practiceLabel: string;
  onSessionSaved?: (state: StoredState) => void;
};

export default function VoiceCoach({ practiceText, practiceLabel, onSessionSaved }: Props) {
  const [status, setStatus] = useState<CoachStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [deepgramConfigured, setDeepgramConfigured] = useState<boolean | null>(null);
  const [usingDeepgram, setUsingDeepgram] = useState(false);
  const statusRef = useRef<CoachStatus>("idle");
  const usingDeepgramRef = useRef(false);
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [interim, setInterim] = useState("");
  const [levelDb, setLevelDb] = useState(-60);
  const [speaking, setSpeaking] = useState(false);
  const [sessionMs, setSessionMs] = useState(0);
  const [speakingMs, setSpeakingMs] = useState(0);
  const [pauseCount, setPauseCount] = useState(0);
  const [longPauseCount, setLongPauseCount] = useState(0);
  const [timeInTargetPct, setTimeInTargetPct] = useState(0);
  const [stored, setStored] = useState<StoredState>({ version: 1, calibration: null, sessions: [] });
  const [calibrationMode, setCalibrationMode] = useState<"none" | "comfortable" | "project">("none");
  const [calibrationSecondsLeft, setCalibrationSecondsLeft] = useState(0);
  const [lastSession, setLastSession] = useState<SessionScore | null>(null);
  const [agentActive, setAgentActive] = useState(false);
  const [agentStepId, setAgentStepId] = useState<string | null>(null);
  const [agentStatus, setAgentStatus] = useState<"idle" | "speaking" | "listening" | "waiting">("idle");
  const [agentPrompt, setAgentPrompt] = useState("Press “Start voice agent” for a guided session.");
  const [voiceCuesEnabled, setVoiceCuesEnabled] = useState(true);
  const lastSpokenCueAtRef = useRef(0);
  const agentActiveRef = useRef(false);
  const agentCancelRef = useRef(false);
  const agentSpeakingRef = useRef(false);
  const agentWsRef = useRef<WebSocket | null>(null);
  const agentAudioCtxRef = useRef<AudioContext | null>(null);
  const agentProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const agentSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const agentPlayQueueRef = useRef<ArrayBuffer[]>([]);
  const agentPlayingRef = useRef(false);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const startAtRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const speakingRef = useRef(false);
  const lastSpeechAtRef = useRef<number | null>(null);
  const silenceStartedAtRef = useRef<number | null>(null);
  const speakingMsRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const dbSamplesRef = useRef<number[]>([]);
  const targetSamplesRef = useRef(0);
  const totalSamplesRef = useRef(0);
  const comfortableSamplesRef = useRef<number[]>([]);
  const projectSamplesRef = useRef<number[]>([]);
  const calibrationModeRef = useRef<"none" | "comfortable" | "project">("none");
  const calibrationEndsAtRef = useRef<number | null>(null);

  useEffect(() => {
    setStored(loadState());
  }, []);

  useEffect(() => {
    calibrationModeRef.current = calibrationMode;
  }, [calibrationMode]);

  const calibration = stored.calibration;
  const activeCalibration = calibration ?? defaultCalibration();

  const transcript = useMemo(
    () => lines.filter((l) => l.final).map((l) => l.text).join(" ").trim(),
    [lines]
  );

  const wordCount = useMemo(() => countWords(transcript), [transcript]);
  const fillerCount = useMemo(() => countFillers(transcript), [transcript]);
  const wpm = useMemo(() => {
    const minutes = Math.max(speakingMs, 1) / 60000;
    if (minutes < 0.08) return 0;
    return Math.round(wordCount / minutes);
  }, [wordCount, speakingMs]);

  const volumeLabel = useMemo(() => {
    if (levelDb < activeCalibration.tooQuietDb) return "Too quiet";
    if (levelDb < activeCalibration.targetMinDb) return "Soft";
    if (levelDb <= activeCalibration.targetMaxDb) return "In target";
    if (levelDb <= activeCalibration.tooLoudDb) return "Strong";
    return "Too loud / clipping risk";
  }, [levelDb, activeCalibration]);

  const paceLabel = useMemo(() => {
    if (!wpm) return "Waiting for speech";
    if (wpm < 110) return "Slow — add energy";
    if (wpm < TARGET_WPM_MIN) return "Slightly slow";
    if (wpm <= TARGET_WPM_MAX) return "Clear pace";
    if (wpm <= 170) return "A bit fast";
    return "Too fast — add pauses";
  }, [wpm]);

  const coachingTips = useMemo(() => {
    const tips: string[] = [];
    if (status !== "listening" && !transcript) {
      return [
        "Press Start coaching, allow microphone access, and read your opening script.",
        "Aim for a steady, supported voice. Project to the back wall without shouting.",
      ];
    }
    if (levelDb < -40) tips.push("Volume is low. Bring the mic 4–6 inches from your mouth and speak on the exhale.");
    if (levelDb > -10) tips.push("You’re peaking hot. Ease off slightly or move the mic a little farther away.");
    if (wpm > 0 && wpm < TARGET_WPM_MIN) tips.push("Slow clarity is good, but add a bit more momentum so the room feels energy.");
    if (wpm > TARGET_WPM_MAX) tips.push("Pace is fast. Mark pauses after key lines and slow down names, numbers, and asks.");
    if (fillerCount >= 3) tips.push("Filler words are creeping in. Replace them with a silent pause.");
    if (longPauseCount >= 2) tips.push("Long pauses detected. Breathe, glance at your script anchor, then continue confidently.");
    if (tips.length === 0) tips.push("Strong delivery. Keep your feet planted, smile before key lines, and pause after your ask.");
    return tips.slice(0, 4);
  }, [status, transcript, levelDb, wpm, fillerCount, longPauseCount]);

  const stopAll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;

    recorderRef.current?.stop();
    recorderRef.current = null;

    if (wsRef.current && wsRef.current.readyState < 2) wsRef.current.close();
    wsRef.current = null;

    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      try { recognitionRef.current.stop(); } catch {}
    }
    recognitionRef.current = null;

    sourceRef.current?.disconnect();
    sourceRef.current = null;
    analyserRef.current?.disconnect();
    analyserRef.current = null;

    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;

    speakingRef.current = false;
    setSpeaking(false);
    statusRef.current = "idle";
    setStatus("idle");
  }, []);

  useEffect(() => stopAll, [stopAll]);

  const startMeter = useCallback((stream: MediaStream) => {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    audioCtxRef.current = ctx;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.85;
    analyserRef.current = analyser;
    const source = ctx.createMediaStreamSource(stream);
    sourceRef.current = source;
    source.connect(analyser);

    const buf = new Float32Array(analyser.fftSize);
    lastTickRef.current = performance.now();

    const tick = () => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const db = rmsToDb(rms);
      setLevelDb((prev) => prev * 0.8 + db * 0.2);

      const now = performance.now();
      const dt = Math.max(0, now - (lastTickRef.current ?? now));
      lastTickRef.current = now;

      const isSpeech = db > -42; // rough speech threshold
      if (isSpeech) {
        lastSpeechAtRef.current = now;
        if (!speakingRef.current) {
          speakingRef.current = true;
          setSpeaking(true);
        }
        if (silenceStartedAtRef.current) {
          const silenceMs = now - silenceStartedAtRef.current;
          if (silenceMs > 600) setPauseCount((c) => c + 1);
          if (silenceMs > 1800) setLongPauseCount((c) => c + 1);
          silenceStartedAtRef.current = null;
        }
        speakingMsRef.current += dt;
        setSpeakingMs(speakingMsRef.current);

        dbSamplesRef.current.push(db);
        totalSamplesRef.current += 1;
        const cal = (loadState().calibration ?? defaultCalibration());
        if (db >= cal.targetMinDb && db <= cal.targetMaxDb) targetSamplesRef.current += 1;
        if (totalSamplesRef.current % 10 === 0) {
          const pct = totalSamplesRef.current ? (targetSamplesRef.current / totalSamplesRef.current) * 100 : 0;
          setTimeInTargetPct(Math.round(pct));
        }

        const mode = calibrationModeRef.current;
        if (mode === "comfortable") comfortableSamplesRef.current.push(db);
        if (mode === "project") projectSamplesRef.current.push(db);
      } else {
        if (speakingRef.current && lastSpeechAtRef.current && now - lastSpeechAtRef.current > 700) {
          speakingRef.current = false;
          setSpeaking(false);
          if (!silenceStartedAtRef.current) silenceStartedAtRef.current = now;
        } else if (!silenceStartedAtRef.current && startAtRef.current) {
          silenceStartedAtRef.current = now;
        }
      }

      if (calibrationEndsAtRef.current && now >= calibrationEndsAtRef.current) {
        calibrationEndsAtRef.current = null;
        const mode = calibrationModeRef.current;
        if (mode === "comfortable") {
          calibrationModeRef.current = "project";
          setCalibrationMode("project");
          setCalibrationSecondsLeft(10);
          calibrationEndsAtRef.current = performance.now() + 10000;
        } else if (mode === "project") {
          calibrationModeRef.current = "none";
          setCalibrationMode("none");
          setCalibrationSecondsLeft(0);
          const newCal = buildCalibration(comfortableSamplesRef.current, projectSamplesRef.current);
          const next = { ...loadState(), calibration: newCal };
          saveState(next);
          setStored(next);
          onSessionSaved?.(next);
        }
      }
      if (calibrationEndsAtRef.current) {
        setCalibrationSecondsLeft(Math.max(0, Math.ceil((calibrationEndsAtRef.current - now) / 1000)));
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [onSessionSaved]);

  const appendFinal = useCallback((text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setLines((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, text: clean, final: true, timestamp: Date.now() }]);
    setInterim("");
  }, []);

  const startBrowserRecognition = useCallback(() => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return false;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    rec.onresult = (event) => {
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript?.trim() || "";
        if (!text) continue;
        if (result.isFinal) appendFinal(text);
        else interimText += `${text} `;
      }
      setInterim(interimText.trim());
    };
    rec.onerror = (e) => {
      if (e.error !== "no-speech" && e.error !== "aborted") {
        setError(`Speech recognition error: ${e.error || "unknown"}`);
      }
    };
    rec.onend = () => {
      if (statusRef.current === "listening" && !usingDeepgramRef.current) {
        try { rec.start(); } catch {}
      }
    };
    recognitionRef.current = rec;
    rec.start();
    return true;
  }, [appendFinal]);

  const startDeepgram = useCallback(async (stream: MediaStream) => {
    const res = await fetch("/api/deepgram/token", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.accessToken) {
      setDeepgramConfigured(Boolean(data.configured));
      return false;
    }
    setDeepgramConfigured(true);

    const params = new URLSearchParams({
      model: "nova-2",
      smart_format: "true",
      interim_results: "true",
      punctuate: "true",
      filler_words: "true",
      utterance_end_ms: "1200",
      vad_events: "true",
    });
    const ws = new WebSocket(`wss://api.deepgram.com/v1/listen?${params.toString()}`, ["token", data.accessToken]);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as DeepgramMessage;
        if (msg.type !== "Results") return;
        const alt = msg.channel?.alternatives?.[0];
        const text = alt?.transcript?.trim();
        if (!text) return;
        if (msg.is_final) appendFinal(text);
        else setInterim(text);
      } catch {}
    };
    ws.onerror = () => setError("Deepgram connection error. Falling back to browser metrics only.");
    ws.onclose = () => { if (wsRef.current === ws) wsRef.current = null; };

    await new Promise<void>((resolve, reject) => {
      ws.onopen = () => resolve();
      ws.onerror = () => reject(new Error("Deepgram websocket failed"));
    });

    const recorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm" });
    recorderRef.current = recorder;
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0 && ws.readyState === WebSocket.OPEN) ws.send(e.data);
    };
    recorder.start(250);
    usingDeepgramRef.current = true;
    setUsingDeepgram(true);
    return true;
  }, [appendFinal]);

  const start = useCallback(async () => {
    setError(null);
    statusRef.current = "requesting";
    setStatus("requesting");
    setLines([]);
    setInterim("");
    setPauseCount(0);
    setLongPauseCount(0);
    setSpeakingMs(0);
    speakingMsRef.current = 0;
    setSessionMs(0);
    setTimeInTargetPct(0);
    setLastSession(null);
    dbSamplesRef.current = [];
    targetSamplesRef.current = 0;
    totalSamplesRef.current = 0;
    startAtRef.current = Date.now();
    lastSpeechAtRef.current = null;
    silenceStartedAtRef.current = null;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      streamRef.current = stream;
      startMeter(stream);

      let dg = false;
      try { dg = await startDeepgram(stream); } catch { dg = false; }
      if (!dg) {
        usingDeepgramRef.current = false;
        setUsingDeepgram(false);
        const browserOk = startBrowserRecognition();
        if (!browserOk) {
          setError("No Deepgram key configured and browser SpeechRecognition is unavailable. You’ll still get volume/pause coaching.");
        }
      }

      statusRef.current = "listening";
      setStatus("listening");
      timerRef.current = window.setInterval(() => {
        if (startAtRef.current) setSessionMs(Date.now() - startAtRef.current);
      }, 250);
    } catch (e) {
      statusRef.current = "error";
      setStatus("error");
      setError(e instanceof Error ? e.message : "Could not access microphone.");
      stopAll();
    }
  }, [startDeepgram, startMeter, startBrowserRecognition, stopAll]);

  const startCalibration = useCallback(async () => {
    setError(null);
    try {
      if (!streamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        streamRef.current = stream;
        startMeter(stream);
      }
      comfortableSamplesRef.current = [];
      projectSamplesRef.current = [];
      calibrationModeRef.current = "comfortable";
      setCalibrationMode("comfortable");
      setCalibrationSecondsLeft(20);
      calibrationEndsAtRef.current = performance.now() + 20000;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not access microphone for calibration.");
    }
  }, [startMeter]);

  const stopVoiceAgent = useCallback(() => {
    agentCancelRef.current = true;
    agentActiveRef.current = false;
    setAgentActive(false);
    setAgentStatus("idle");
    setAgentStepId(null);
    if (agentWsRef.current && agentWsRef.current.readyState < 2) agentWsRef.current.close();
    agentWsRef.current = null;
    agentProcessorRef.current?.disconnect();
    agentProcessorRef.current = null;
    agentSourceRef.current?.disconnect();
    agentSourceRef.current = null;
    if (agentAudioCtxRef.current) { agentAudioCtxRef.current.close().catch(() => {}); agentAudioCtxRef.current = null; }
    agentPlayQueueRef.current = [];
    agentPlayingRef.current = false;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const agentSay = useCallback(async (text: string, prompt?: string) => {
    if (agentCancelRef.current || agentSpeakingRef.current) return;
    agentSpeakingRef.current = true;
    setAgentStatus("speaking");
    if (prompt) setAgentPrompt(prompt);
    try {
      await speakAgent(text);
    } finally {
      agentSpeakingRef.current = false;
    }
    if (!agentCancelRef.current) setAgentStatus(statusRef.current === "listening" ? "listening" : "waiting");
  }, []);

  useEffect(() => {
    if (status !== "listening" || !voiceCuesEnabled || !agentActive) return;
    if (agentWsRef.current) return; // Deepgram Agent WS handles conversation
    const now = Date.now();
    if (now - lastSpokenCueAtRef.current < 12000) return;
    if (agentSpeakingRef.current) return;
    let cue = "";
    if (levelDb < -42) cue = "Speak a bit louder.";
    else if (levelDb > -8) cue = "Ease off a little.";
    else if (wpm > 155) cue = "Slow down a little.";
    else if (wpm > 0 && wpm < 105) cue = "Add a bit more energy.";
    else if (fillerCount >= 3 && fillerCount % 3 === 0) cue = "Pause instead of using fillers.";
    if (!cue) return;
    lastSpokenCueAtRef.current = now;
    void agentSay(cue);
  }, [status, voiceCuesEnabled, agentActive, levelDb, wpm, fillerCount, agentSay]);

  const playAgentAudioQueue = useCallback(async () => {
    if (agentPlayingRef.current) return;
    agentPlayingRef.current = true;
    try {
      while (agentPlayQueueRef.current.length) {
        const chunk = agentPlayQueueRef.current.shift()!;
        const ctx = agentAudioCtxRef.current ?? new AudioContext({ sampleRate: 24000 });
        agentAudioCtxRef.current = ctx;
        if (ctx.state === "suspended") await ctx.resume();
        const pcm = new Int16Array(chunk);
        const float = new Float32Array(pcm.length);
        for (let i = 0; i < pcm.length; i++) float[i] = pcm[i] / 32768;
        const buffer = ctx.createBuffer(1, float.length, 24000);
        buffer.getChannelData(0).set(float);
        await new Promise<void>((resolve) => {
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.connect(ctx.destination);
          src.onended = () => resolve();
          src.start();
        });
      }
    } finally {
      agentPlayingRef.current = false;
    }
  }, []);

  const startVoiceAgent = useCallback(async () => {
    if (agentActiveRef.current) return;
    setError(null);
    agentCancelRef.current = false;
    agentActiveRef.current = true;
    setAgentActive(true);
    setAgentStatus("waiting");
    setAgentPrompt("Connecting live voice agent...");

    try {
      const tokenRes = await fetch("/api/deepgram/token", { cache: "no-store" });
      const tokenData = await tokenRes.json().catch(() => ({}));
      if (!tokenRes.ok || !tokenData.accessToken) {
        throw new Error(tokenData.error || "Deepgram token unavailable for voice agent.");
      }

      const stream = streamRef.current ?? await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!streamRef.current) {
        streamRef.current = stream;
        startMeter(stream);
      }

      const ws = new WebSocket("wss://agent.deepgram.com/v1/agent/converse", ["token", tokenData.accessToken]);
      agentWsRef.current = ws;

      ws.onopen = () => {
        const settings = {
          type: "Settings",
          audio: {
            input: { encoding: "linear16", sample_rate: 48000 },
            output: { encoding: "linear16", sample_rate: 24000, container: "none" },
          },
          agent: {
            listen: { provider: { type: "deepgram", model: "flux-general-en", version: "v2" } },
            think: {
              provider: { type: "deepgram", model: "think-fast", temperature: 0.6, voice_prompt_opt_out: false },
              prompt: `You are George's live presentation coach voice agent. Be warm, clear, and concise. Guide him through: 1) breathing (inhale 4, exhale 6), 2) resonance/articulation warmup, 3) explain scoring (loudness, pace 120-150 wpm, pauses, fillers, script coverage, eloquence), 4) calibration (20s comfortable, 10s back-of-room), 5) live practice. React in real time: if he asks, coach him. Encourage pauses instead of fillers. Keep responses short and spoken-friendly. Current practice script label: ${practiceLabel}. Script:\n${practiceText.slice(0, 1800)}`,
            },
            think_live: {
              provider: {
                type: "deepgram",
                version: "v1",
                agent_backchannel_sensitivity: 0.73,
                presence_check_max_count: 3,
                presence_check_interval_ms: 8000,
                frustration_max_count: 3,
                restricted_terms: ["human", "transfer"],
              },
            },
            speak: { provider: { type: "deepgram", model: "flux-colin-en", version: "v2", speed: 1 } },
            greeting: "Hi George. I’m your live presentation coach. Let’s start with a quick breath: inhale for four, exhale for six. When you’re ready, say: I’m ready.",
          },
        };
        ws.send(JSON.stringify(settings));
        setAgentStatus("listening");
        setAgentPrompt("Agent connected. Say “I’m ready” or start the breathing exercise. The agent is listening live.");
      };

      ws.onmessage = async (event) => {
        if (typeof event.data !== "string") {
          const buf = event.data instanceof ArrayBuffer ? event.data : await (event.data as Blob).arrayBuffer();
          agentPlayQueueRef.current.push(buf);
          void playAgentAudioQueue();
          return;
        }
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "ConversationText" && msg.content) {
            setAgentPrompt(String(msg.content));
          } else if (msg.type === "UserStartedSpeaking") {
            setAgentStatus("listening");
          } else if (msg.type === "AgentAudioDone") {
            setAgentStatus("listening");
          } else if (msg.type === "Error") {
            setError(msg.description || msg.message || "Voice agent error");
          }
        } catch {}
      };

      ws.onerror = () => setError("Deepgram voice agent connection error.");
      ws.onclose = () => {
        if (agentActiveRef.current) {
          agentActiveRef.current = false;
          setAgentActive(false);
          setAgentStatus("idle");
        }
      };

      // Mic capture as linear16 PCM 48k
      const audioCtx = new AudioContext({ sampleRate: 48000 });
      agentAudioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      agentSourceRef.current = source;
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      agentProcessorRef.current = processor;
      processor.onaudioprocess = (e) => {
        const wsCur = agentWsRef.current;
        if (!wsCur || wsCur.readyState !== WebSocket.OPEN) return;
        const input = e.inputBuffer.getChannelData(0);
        const pcm = new Int16Array(input.length);
        for (let i = 0; i < input.length; i++) {
          const s = Math.max(-1, Math.min(1, input[i]));
          pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        wsCur.send(pcm.buffer);
      };
      source.connect(processor);
      processor.connect(audioCtx.destination);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to start Deepgram voice agent.");
      stopVoiceAgent();
    }
  }, [playAgentAudioQueue, startMeter, stopVoiceAgent, practiceText, practiceLabel]);

  const finishAndStop = useCallback(() => {
    const transcriptNow = lines.filter((l) => l.final).map((l) => l.text).join(" ").trim();
    const durationMs = startAtRef.current ? Date.now() - startAtRef.current : sessionMs;
    const speakingNow = speakingMsRef.current;
    const samples = dbSamplesRef.current;
    const avgDb = samples.length ? samples.reduce((a, b) => a + b, 0) / samples.length : -60;
    const peakDb = samples.length ? Math.max(...samples) : -60;
    const targetPct = totalSamplesRef.current ? (targetSamplesRef.current / totalSamplesRef.current) * 100 : 0;
    const minutes = Math.max(speakingNow, 1) / 60000;
    const wc = transcriptNow.trim() ? transcriptNow.trim().split(/\s+/).length : 0;
    const fillerCountNow = countFillers(transcriptNow);
    const wpmNow = minutes > 0.08 ? Math.round(wc / minutes) : 0;
    const fillerRatePerMin = minutes > 0.08 ? fillerCountNow / minutes : 0;
    const pauseQuality = computePauseQuality(pauseCount, longPauseCount, speakingNow);
    const scriptCompletion = scriptCompletionPct(transcriptNow, practiceText);
    const scriptMisses = scriptKeyMisses(transcriptNow, practiceText);
    const eloquence = computeEloquence({
      transcript: transcriptNow,
      wpm: wpmNow,
      fillerRatePerMin,
      pauseQuality,
      timeInTargetPct: targetPct,
      avgDb,
      scriptCompletion,
      calibration: stored.calibration,
    });
    const { recommendations, strengths } = getRecommendations({
      calibration: stored.calibration,
      avgDb,
      peakDb,
      timeInTargetPct: targetPct,
      wpm: wpmNow,
      fillerRatePerMin,
      pauseQuality,
      scriptCompletion,
      scriptMisses,
    });
    if (eloquence.notes[0] && !eloquence.notes[0].startsWith("Eloquence is strong")) {
      recommendations.unshift(eloquence.notes[0]);
    }

    const session: SessionScore = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      durationMs,
      speakingMs: speakingNow,
      avgDb,
      peakDb,
      timeInTargetPct: Math.round(targetPct),
      wpm: wpmNow,
      fillerCount: fillerCountNow,
      fillerRatePerMin: Number(fillerRatePerMin.toFixed(2)),
      pauseCount,
      longPauseCount,
      pauseQuality,
      scriptCompletion,
      scriptLabel: practiceLabel,
      transcript: transcriptNow,
      eloquence,
      recommendations: recommendations.slice(0, 5),
      strengths,
    };

    stopAll();
    setLastSession(session);
    const next: StoredState = { ...loadState(), sessions: [session, ...loadState().sessions].slice(0, 30) };
    saveState(next);
    setStored(next);
    onSessionSaved?.(next);
  }, [lines, sessionMs, pauseCount, longPauseCount, practiceText, practiceLabel, stored.calibration, stopAll, onSessionSaved]);

  const reset = useCallback(() => {
    stopAll();
    setLines([]);
    setInterim("");
    setError(null);
    setLevelDb(-60);
    setSessionMs(0);
    setSpeakingMs(0);
    setPauseCount(0);
    setLongPauseCount(0);
    setTimeInTargetPct(0);
    setLastSession(null);
    dbSamplesRef.current = [];
    targetSamplesRef.current = 0;
    totalSamplesRef.current = 0;
    comfortableSamplesRef.current = [];
    projectSamplesRef.current = [];
    calibrationModeRef.current = "none";
    setCalibrationMode("none");
    setCalibrationSecondsLeft(0);
    calibrationEndsAtRef.current = null;
    usingDeepgramRef.current = false;
    setUsingDeepgram(false);
  }, [stopAll]);

  const dbPercent = clamp(((levelDb + 60) / 60) * 100, 0, 100);
  const streak = useMemo(() => computeStreak(stored.sessions), [stored.sessions]);
  const bestEloquence = useMemo(() => stored.sessions.reduce((m, s) => Math.max(m, s.eloquence?.overall ?? 0), 0), [stored.sessions]);
  const avgEloquence = useMemo(() => {
    if (!stored.sessions.length) return 0;
    return Math.round(stored.sessions.reduce((a, s) => a + (s.eloquence?.overall ?? 0), 0) / stored.sessions.length);
  }, [stored.sessions]);
  const latest = lastSession ?? stored.sessions[0] ?? null;

  return (
    <section className="glass-strong p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="label text-accent">Live voice coach</p>
          <h2 className="mt-3 text-2xl font-medium tracking-[-0.03em] text-ink sm:text-3xl">Practice out loud</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2">
            Real-time loudness, pacing, pauses, and transcript feedback. Uses Deepgram live transcription (the same speech stack used in many Omi-style voice agents) when <code className="rounded bg-white/5 px-1.5 py-0.5 text-[0.9em]">DEEPGRAM_API_KEY</code> is configured; otherwise falls back to browser speech recognition where available.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!agentActive ? (
            <button type="button" onClick={startVoiceAgent} className="label inline-flex items-center rounded-full bg-accent px-4 py-2.5 text-white transition hover:bg-accent-bright">
              Start voice agent
            </button>
          ) : (
            <button type="button" onClick={stopVoiceAgent} className="label inline-flex items-center rounded-full border border-line-strong bg-white/[0.04] px-4 py-2.5 text-ink transition hover:bg-white/[0.08]">
              Stop agent
            </button>
          )}
          {status !== "listening" ? (
            <button type="button" onClick={start} className="label inline-flex items-center rounded-full border border-line px-4 py-2.5 text-ink-2 transition hover:border-line-strong hover:text-ink">
              Start mic
            </button>
          ) : (
            <button type="button" onClick={finishAndStop} className="label inline-flex items-center rounded-full border border-line-strong bg-white/[0.04] px-4 py-2.5 text-ink transition hover:bg-white/[0.08]">
              Stop & score
            </button>
          )}
          <button type="button" onClick={startCalibration} className="label inline-flex items-center rounded-full border border-line px-4 py-2.5 text-ink-2 transition hover:border-line-strong hover:text-ink">
            {calibration ? "Recalibrate" : "Calibrate"}
          </button>
          <button type="button" onClick={() => setVoiceCuesEnabled((v) => !v)} className="label inline-flex items-center rounded-full border border-line px-4 py-2.5 text-ink-2 transition hover:border-line-strong hover:text-ink">
            Voice cues: {voiceCuesEnabled ? "On" : "Off"}
          </button>
          <button type="button" onClick={reset} className="label inline-flex items-center rounded-full border border-line px-4 py-2.5 text-ink-2 transition hover:border-line-strong hover:text-ink">
            Reset
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-[18px] border border-[#d4522f44] bg-[#d4522f0d] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="label-quiet text-accent-bright">Voice agent</p>
          <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-ink-3">
            {agentActive ? (agentStatus === "speaking" ? "Agent speaking" : agentStatus === "listening" ? "Listening to you" : "Waiting") : "Ready"}
          </span>
        </div>
        <p className="mt-3 text-lg font-medium text-ink sm:text-xl">Say this now</p>
        <pre className="mt-3 whitespace-pre-wrap font-sans text-base leading-8 text-ink-2 sm:text-lg">{agentPrompt}</pre>
        {!agentActive && status !== "listening" ? (
          <p className="mt-3 text-sm text-ink-3">Press <span className="text-ink-2">Start voice agent</span> for a guided breathing, calibration, and live practice session. It will speak to you through Deepgram TTS.</p>
        ) : null}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-[14px] border border-line bg-white/[0.02] p-3">
          <p className="label-quiet">Calibration</p>
          <p className="mt-2 text-sm text-ink">
            {calibrationMode !== "none"
              ? `${calibrationMode === "comfortable" ? "Comfortable voice" : "Back-of-room voice"} — ${calibrationSecondsLeft}s`
              : calibration ? "Personal targets set" : "Not calibrated"}
          </p>
          <p className="mt-1 text-xs text-ink-3">
            {calibration
              ? `Target ${Math.round(calibration.targetMinDb)} to ${Math.round(calibration.targetMaxDb)} dBFS`
              : "Run 20s comfortable + 10s back-of-room."}
          </p>
        </div>
        <div className="rounded-[14px] border border-line bg-white/[0.02] p-3">
          <p className="label-quiet">Target zone</p>
          <p className="mt-2 text-sm text-ink">{timeInTargetPct}% in target</p>
          <p className="mt-1 text-xs text-ink-3">Based on your calibrated loudness range.</p>
        </div>
        <div className="rounded-[14px] border border-line bg-white/[0.02] p-3">
          <p className="label-quiet">Script</p>
          <p className="mt-2 text-sm text-ink truncate">{practiceLabel}</p>
          <p className="mt-1 text-xs text-ink-3">Script-aware scoring uses the selected practice text.</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[18px] border border-line bg-black/20 p-4">
          <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-ink-3">
            <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 ${status === "listening" ? "border-[#d4522f66] text-accent-bright" : "border-line text-ink-3"}`}>
              <span className={`h-2 w-2 rounded-full ${status === "listening" ? "bg-accent animate-pulse" : "bg-ink-muted"}`} />
              {status === "listening" ? "Listening" : status === "requesting" ? "Requesting mic" : "Idle"}
            </span>
            <span className="rounded-full border border-line px-3 py-1">{usingDeepgram ? "Deepgram live" : "Browser fallback"}</span>
            <span className="rounded-full border border-line px-3 py-1">{formatDuration(sessionMs)}</span>
          </div>

          <div className="mt-5">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="label-quiet">Loudness</p>
                <p className="mt-1 text-lg text-ink">{Math.round(levelDb)} dBFS <span className="text-sm text-ink-3">· {volumeLabel}</span></p>
              </div>
              <p className="text-xs text-ink-3">{speaking ? "Speaking" : "Silence"}</p>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/5">
              <div className="h-full rounded-full bg-gradient-to-r from-[#7a3a2a] via-accent to-[#ff845f] transition-[width] duration-100" style={{ width: `${dbPercent}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-ink-muted">
              <span>quiet</span><span>target</span><span>hot</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Metric label="Pace" value={wpm ? `${wpm} wpm` : "—"} detail={paceLabel} />
            <Metric label="Words" value={String(wordCount)} detail={`${formatDuration(speakingMs)} speaking`} />
            <Metric label="Fillers" value={String(fillerCount)} detail={fillerCount >= 3 ? "Trim them" : "Keep clean"} />
            <Metric label="Pauses" value={String(pauseCount)} detail={`${longPauseCount} long`} />
          </div>

          <div className="mt-5">
            <p className="label-quiet">Transcript</p>
            <div className="mt-2 min-h-[160px] max-h-[280px] overflow-y-auto rounded-[14px] border border-line bg-[#0a0908]/70 p-4 text-sm leading-7 text-ink-2">
              {transcript || interim ? (
                <>
                  <span>{transcript}</span>
                  {interim ? <span className="text-ink-muted"> {interim}</span> : null}
                </>
              ) : (
                <span className="text-ink-muted">Your transcript will appear here. Read the opening script or practice your own intro.</span>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-[18px] border border-line bg-black/20 p-4">
          <p className="label-quiet">Coaching feedback</p>
          <div className="mt-3 space-y-3">
            {coachingTips.map((tip, i) => (
              <div key={i} className="rounded-[14px] border border-line bg-white/[0.02] px-4 py-3 text-sm leading-6 text-ink-2">
                {tip}
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-[14px] border border-line bg-white/[0.02] p-4">
            <p className="label-quiet">Targets</p>
            <ul className="mt-3 space-y-2 text-sm text-ink-2">
              <li><span className="text-ink">Loudness:</span> {calibration ? `personal target ${Math.round(calibration.targetMinDb)} to ${Math.round(calibration.targetMaxDb)} dBFS` : "calibrate for personal targets"}.</li>
              <li><span className="text-ink">Pace:</span> {TARGET_WPM_MIN}–{TARGET_WPM_MAX} wpm for clear hosting.</li>
              <li><span className="text-ink">Pauses:</span> pause after key lines, names, numbers, and asks.</li>
              <li><span className="text-ink">Fillers:</span> replace “um/like/you know” with silence.</li>
            </ul>
          </div>

          {latest ? (
            <div className="mt-5 rounded-[14px] border border-line bg-white/[0.02] p-4">
              <p className="label-quiet">Last session score</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-lg border border-line p-2"><p className="text-ink-muted text-xs">Eloquence</p><p className="text-ink text-lg">{latest.eloquence?.overall ?? "—"}</p></div>
                <div className="rounded-lg border border-line p-2"><p className="text-ink-muted text-xs">Script</p><p className="text-ink text-lg">{latest.scriptCompletion}%</p></div>
                <div className="rounded-lg border border-line p-2"><p className="text-ink-muted text-xs">In target</p><p className="text-ink text-lg">{latest.timeInTargetPct}%</p></div>
                <div className="rounded-lg border border-line p-2"><p className="text-ink-muted text-xs">Pause quality</p><p className="text-ink text-lg">{latest.pauseQuality}</p></div>
              </div>
              <div className="mt-3 text-xs text-ink-3 space-y-1">
                <p>Clarity {latest.eloquence?.clarity ?? "—"} · Pacing {latest.eloquence?.pacing ?? "—"} · Vocal {latest.eloquence?.vocalControl ?? "—"} · Concision {latest.eloquence?.concision ?? "—"} · Confidence {latest.eloquence?.confidence ?? "—"}</p>
                {latest.recommendations?.[0] ? <p className="text-accent-bright">Next drill: {latest.recommendations[0]}</p> : null}
              </div>
            </div>
          ) : null}

          {error ? <p className="mt-4 rounded-[14px] border border-[#d4522f44] bg-[#d4522f12] px-4 py-3 text-sm text-[#ffb7a3]">{error}</p> : null}
          {deepgramConfigured === false ? (
            <p className="mt-4 rounded-[14px] border border-line px-4 py-3 text-xs leading-5 text-ink-3">
              Deepgram not configured. Add <code className="text-ink-2">DEEPGRAM_API_KEY=...</code> to <code className="text-ink-2">.env.local</code> and restart <code className="text-ink-2">npm run dev</code> for live Deepgram transcription. Browser SpeechRecognition may still provide transcripts in supported browsers.
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 rounded-[18px] border border-line bg-black/20 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="label-quiet">Progress tracking</p>
            <p className="mt-1 text-sm text-ink-2">Local sessions saved in this browser.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs text-ink-3">
            <span className="rounded-full border border-line px-3 py-1">Streak {streak} day{streak === 1 ? "" : "s"}</span>
            <span className="rounded-full border border-line px-3 py-1">Avg eloquence {avgEloquence || "—"}</span>
            <span className="rounded-full border border-line px-3 py-1">Best {bestEloquence || "—"}</span>
            <span className="rounded-full border border-line px-3 py-1">{stored.sessions.length} sessions</span>
          </div>
        </div>
        {stored.sessions.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs text-ink-3">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="py-2 pr-3">When</th>
                  <th className="py-2 pr-3">Script</th>
                  <th className="py-2 pr-3">Eloquence</th>
                  <th className="py-2 pr-3">WPM</th>
                  <th className="py-2 pr-3">Target</th>
                  <th className="py-2 pr-3">Fillers/min</th>
                  <th className="py-2 pr-3">Script %</th>
                </tr>
              </thead>
              <tbody>
                {stored.sessions.slice(0, 8).map((s) => (
                  <tr key={s.id} className="border-b border-line/60">
                    <td className="py-2 pr-3">{new Date(s.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-3 text-ink-2">{s.scriptLabel}</td>
                    <td className="py-2 pr-3 text-ink">{s.eloquence?.overall ?? "—"}</td>
                    <td className="py-2 pr-3">{s.wpm}</td>
                    <td className="py-2 pr-3">{s.timeInTargetPct}%</td>
                    <td className="py-2 pr-3">{s.fillerRatePerMin}</td>
                    <td className="py-2 pr-3">{s.scriptCompletion}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-ink-3">No sessions yet. Calibrate, practice a script, then press Stop &amp; score.</p>
        )}
      </div>
    </section>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-[14px] border border-line bg-white/[0.02] p-3">
      <p className="label-quiet">{label}</p>
      <p className="mt-2 text-xl font-medium tracking-[-0.02em] text-ink">{value}</p>
      <p className="mt-1 text-xs leading-5 text-ink-3">{detail}</p>
    </div>
  );
}