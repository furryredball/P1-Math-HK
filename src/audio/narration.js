import { store } from "../state/store.js";

let currentAudio = null;
let speakCallback = null;

export function onSpeakStateChange(cb) {
  speakCallback = cb;
}

export function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  if (speakCallback) speakCallback(false);
}

export function speakText(zh, en, forcedLang = null) {
  if (!store.stats.voiceOn && !forcedLang) return;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  stopSpeaking();
  const useEn = forcedLang === "en-US" || (!forcedLang && store.langMode === "en");
  const lang = useEn ? "en-US" : "zh-HK";
  const text = useEn ? en : zh;
  if (!text) return;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.92;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find(v => v.lang.toLowerCase() === lang.toLowerCase())
    || voices.find(v => v.lang.toLowerCase().startsWith(useEn ? "en" : "zh"));
  if (match) utterance.voice = match;

  utterance.onstart = () => speakCallback && speakCallback(true);
  utterance.onend = () => speakCallback && speakCallback(false);
  utterance.onerror = () => speakCallback && speakCallback(false);
  window.speechSynthesis.speak(utterance);
}
