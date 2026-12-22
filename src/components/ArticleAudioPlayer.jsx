"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Headphones, Play, Pause, Square, Volume2, Mic } from "lucide-react";
import { buildNewsreaderScript } from "@/lib/audio/newsreaderScript";

const SPEEDS = [
  { rate: 0.9, label: "0.9x" },
  { rate: 1, label: "1x" },
  { rate: 1.15, label: "1.15x" },
  { rate: 1.3, label: "1.3x" },
];

const CLOUD_VOICE_ID = "__kemut_cloud_tts__";

function formatClock(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function scoreBrowserVoice(voice, targetLangPrefix) {
  const lang = String(voice?.lang || "").toLowerCase();
  const name = String(voice?.name || "").toLowerCase();

  if (!lang.startsWith(targetLangPrefix)) return -999;

  let score = 10;
  if (lang === (targetLangPrefix === "en" ? "en-us" : "id-id")) score += 20;
  if (/natural|neural|online/.test(name)) score += 120;
  if (/google/.test(name)) score += 95;
  if (/wavenet|studio|enhanced|premium|siri/.test(name)) score += 85;
  if (/gadis|ardi|damayanti|jenny|aria|guy/.test(name)) score += 30;
  if (!voice.localService) score += 15;
  if (/espeak|festival|mbrola|eloquence/.test(name)) score -= 120;

  return score;
}

function formatShortVoiceLabel(voice, index) {
  const raw = String(voice?.name || `Suara ${index + 1}`);
  const clean = raw
    .replace(/Microsoft\s+/i, "")
    .replace(/Online\s*\(Natural\)\s*-\s*Indonesian.*/i, "Natural")
    .replace(/Online\s*\(Natural\)\s*-\s*English.*/i, "Natural")
    .replace(/\s*\(Indonesia\)/i, "")
    .replace(/Google Bahasa Indonesia/i, "Google ID")
    .trim();
  return clean.length > 22 ? `${clean.slice(0, 20)}…` : clean;
}

export default function ArticleAudioPlayer({
  audioUrl = "",
  title = "",
  spokenText = "",
  spokenSegments = null,
  readingTimeMinutes = 3,
  language = "id",
}) {
  const hasAudioFile = Boolean(String(audioUrl || "").trim());
  const targetLangPrefix = language === "en" ? "en" : "id";

  // Uploaded audio file state
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Newsreader TTS state
  const [ttsSupported, setTtsSupported] = useState(false);
  const [ttsStatus, setTtsStatus] = useState("idle"); // idle | loading | playing | paused
  const [unitIndex, setUnitIndex] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(1); // default 1x
  const [browserVoices, setBrowserVoices] = useState([]);
  const [selectedVoiceId, setSelectedVoiceId] = useState(CLOUD_VOICE_ID);
  const [statusError, setStatusError] = useState("");

  const ttsActiveRef = useRef(false);
  const pauseTimerRef = useRef(null);
  const cloudAudioRef = useRef(null);
  const speedRef = useRef(SPEEDS[1].rate);
  const selectedVoiceRef = useRef(CLOUD_VOICE_ID);
  const unitIndexRef = useRef(0);
  const prefetchedUrlsRef = useRef(new Set());

  const currentSpeed = SPEEDS[speedIdx] || SPEEDS[1];

  useEffect(() => {
    speedRef.current = currentSpeed.rate;
  }, [currentSpeed.rate]);

  useEffect(() => {
    selectedVoiceRef.current = selectedVoiceId;
  }, [selectedVoiceId]);

  const units = useMemo(() => {
    if (Array.isArray(spokenSegments) && spokenSegments.length > 0) {
      return spokenSegments;
    }
    return buildNewsreaderScript({
      title,
      spokenText,
      language,
    });
  }, [spokenSegments, title, spokenText, language]);

  // Deteksi & ranking suara browser + pilih otomatis suara paling natural
  useEffect(() => {
    if (hasAudioFile || typeof window === "undefined") return;
    const hasSynth = "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
    setTtsSupported(true);

    if (!hasSynth) {
      setBrowserVoices([]);
      setSelectedVoiceId(CLOUD_VOICE_ID);
      return;
    }

    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const all = synth.getVoices?.() || [];
      const ranked = all
        .map((voice) => ({ voice, score: scoreBrowserVoice(voice, targetLangPrefix) }))
        .filter((entry) => entry.score > -500)
        .sort((a, b) => b.score - a.score);

      const deduped = [];
      const seen = new Set();
      for (const entry of ranked) {
        const key = entry.voice.voiceURI || entry.voice.name;
        if (!seen.has(key)) {
          seen.add(key);
          deduped.push(entry);
        }
        if (deduped.length >= 4) break;
      }

      setBrowserVoices(deduped.map((d) => d.voice));

      // Pilih suara terbaik secara otomatis (utamakan Neural/Google/Natural/Apple; jika hanya suara robotik lama, gunakan Suara Cloud)
      if (deduped.length > 0 && deduped[0].score >= 50) {
        const topKey = deduped[0].voice.voiceURI || deduped[0].voice.name;
        setSelectedVoiceId((prev) =>
          prev === CLOUD_VOICE_ID || !deduped.some((d) => (d.voice.voiceURI || d.voice.name) === prev)
            ? topKey
            : prev
        );
      } else {
        // Jika tidak ada suara Bahasa Indonesia berkualitas di browser (mis. Firefox Desktop),
        // gunakan Suara Cloud agar pelafalan Bahasa Indonesia tetap natural.
        setSelectedVoiceId(CLOUD_VOICE_ID);
      }
    };

    loadVoices();
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", loadVoices);
      return () => synth.removeEventListener("voiceschanged", loadVoices);
    }
    synth.onvoiceschanged = loadVoices;
    return undefined;
  }, [hasAudioFile, targetLangPrefix]);

  function clearScheduledPause() {
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
  }

  function stopCloudAudio() {
    const audio = cloudAudioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.oncanplaythrough = null;
      audio.pause();
      audio.src = "";
      cloudAudioRef.current = null;
    }
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      ttsActiveRef.current = false;
      clearScheduledPause();
      stopCloudAudio();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function prefetchCloudUnit(idx) {
    if (idx >= units.length) return;
    const text = units[idx]?.text;
    if (!text) return;
    const url = `/api/article-audio?lang=${targetLangPrefix}&q=${encodeURIComponent(text)}`;
    if (prefetchedUrlsRef.current.has(url)) return;
    prefetchedUrlsRef.current.add(url);
    fetch(url).catch(() => {});
  }

  function scheduleNextUnit(currentIdx, currentPauseMs, rateMultiplier) {
    clearScheduledPause();
    const nextIdx = currentIdx + 1;
    if (nextIdx >= units.length) {
      ttsActiveRef.current = false;
      setTtsStatus("idle");
      setUnitIndex(0);
      unitIndexRef.current = 0;
      return;
    }

    // Jeda napas alami disesuaikan kecepatan baca
    const delayMs = Math.max(60, Math.round((currentPauseMs || 220) / Math.max(0.85, rateMultiplier)));
    pauseTimerRef.current = setTimeout(() => {
      if (!ttsActiveRef.current) return;
      playUnitAt(nextIdx);
    }, delayMs);
  }

  function playCloudUnitAt(idx) {
    if (!ttsActiveRef.current || idx >= units.length) {
      ttsActiveRef.current = false;
      setTtsStatus("idle");
      setUnitIndex(0);
      unitIndexRef.current = 0;
      return;
    }

    const unit = units[idx];
    const url = `/api/article-audio?lang=${targetLangPrefix}&q=${encodeURIComponent(unit.text)}`;
    stopCloudAudio();

    setTtsStatus("loading");
    setStatusError("");
    const audio = new Audio(url);
    cloudAudioRef.current = audio;

    const effectiveRate = Math.min(1.8, Math.max(0.75, speedRef.current * (unit.rateFactor || 1)));
    audio.playbackRate = effectiveRate;

    // Pre-fetch 1 segmen berikutnya agar transisi antar kalimat mulus tanpa tersendat
    prefetchCloudUnit(idx + 1);

    audio.onplaying = () => {
      if (!ttsActiveRef.current) return;
      setTtsStatus("playing");
    };

    audio.onended = () => {
      if (!ttsActiveRef.current) return;
      scheduleNextUnit(idx, unit.pauseAfterMs, speedRef.current);
    };

    audio.onerror = () => {
      if (!ttsActiveRef.current) return;
      // Fallback otomatis ke suara browser jika koneksi suara cloud gagal
      const hasSynth = typeof window !== "undefined" && "speechSynthesis" in window;
      if (hasSynth && browserVoices.length > 0) {
        const fallbackVoiceKey = browserVoices[0].voiceURI || browserVoices[0].name;
        selectedVoiceRef.current = fallbackVoiceKey;
        setSelectedVoiceId(fallbackVoiceKey);
        playSpeechSynthUnitAt(idx);
        return;
      }
      ttsActiveRef.current = false;
      setTtsStatus("idle");
      setStatusError("Audio tidak dapat dimuat");
    };

    audio.play().catch(() => {
      if (!ttsActiveRef.current) return;
      setTtsStatus("paused");
    });
  }

  function playSpeechSynthUnitAt(idx) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (!ttsActiveRef.current || idx >= units.length) {
      ttsActiveRef.current = false;
      setTtsStatus("idle");
      setUnitIndex(0);
      unitIndexRef.current = 0;
      return;
    }

    const synth = window.speechSynthesis;
    const unit = units[idx];
    const utter = new SpeechSynthesisUtterance(unit.text);
    const fullLang = targetLangPrefix === "en" ? "en-US" : "id-ID";
    utter.lang = fullLang;

    // Terapkan variasi kecepatan & intonasi halus per jenis segmen (judul vs kutipan vs isi)
    const effectiveRate = Math.min(1.8, Math.max(0.75, speedRef.current * (unit.rateFactor || 1)));
    utter.rate = effectiveRate;
    utter.pitch = unit.pitch || 1;

    const allVoices = synth.getVoices?.() || [];
    const matched =
      allVoices.find((v) => (v.voiceURI || v.name) === selectedVoiceRef.current) ||
      browserVoices[0] ||
      allVoices.find((v) => v.lang?.toLowerCase().startsWith(targetLangPrefix));

    if (matched) utter.voice = matched;

    utter.onstart = () => {
      if (!ttsActiveRef.current) return;
      setTtsStatus("playing");
    };

    utter.onend = () => {
      if (!ttsActiveRef.current) return;
      scheduleNextUnit(idx, unit.pauseAfterMs, speedRef.current);
    };

    utter.onerror = (ev) => {
      if (ev?.error === "interrupted" || ev?.error === "canceled") return;
      if (!ttsActiveRef.current) return;
      scheduleNextUnit(idx, 120, speedRef.current);
    };

    synth.speak(utter);
  }

  function playUnitAt(idx) {
    if (idx >= units.length) {
      ttsActiveRef.current = false;
      setTtsStatus("idle");
      setUnitIndex(0);
      unitIndexRef.current = 0;
      return;
    }

    setUnitIndex(idx);
    unitIndexRef.current = idx;
    setStatusError("");

    const useCloud =
      selectedVoiceRef.current === CLOUD_VOICE_ID ||
      typeof window === "undefined" ||
      !("speechSynthesis" in window);

    if (useCloud) {
      playCloudUnitAt(idx);
    } else {
      playSpeechSynthUnitAt(idx);
    }
  }

  function handleToggleFileAudio() {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.playbackRate = speedRef.current;
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }

  function handleSeekFile(e) {
    const el = audioRef.current;
    if (!el || !duration) return;
    const nextTime = Number(e.target.value);
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  function handleToggleTts() {
    if (!ttsSupported || units.length === 0) return;

    const usingCloud = selectedVoiceRef.current === CLOUD_VOICE_ID;

    if (ttsStatus === "playing" || ttsStatus === "loading") {
      clearScheduledPause();
      ttsActiveRef.current = false;
      if (usingCloud) {
        cloudAudioRef.current?.pause();
      } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.pause();
      }
      setTtsStatus("paused");
      return;
    }

    if (ttsStatus === "paused") {
      ttsActiveRef.current = true;
      setTtsStatus("playing");
      if (usingCloud && cloudAudioRef.current) {
        cloudAudioRef.current.play().catch(() => playUnitAt(unitIndexRef.current));
      } else if (!usingCloud && typeof window !== "undefined" && "speechSynthesis" in window) {
        const synth = window.speechSynthesis;
        if (synth.paused) {
          synth.resume();
        } else {
          playUnitAt(unitIndexRef.current);
        }
      } else {
        playUnitAt(unitIndexRef.current);
      }
      return;
    }

    clearScheduledPause();
    stopCloudAudio();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    ttsActiveRef.current = true;
    playUnitAt(0);
  }

  function handleStopTts() {
    ttsActiveRef.current = false;
    clearScheduledPause();
    stopCloudAudio();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setTtsStatus("idle");
    setUnitIndex(0);
    unitIndexRef.current = 0;
    setStatusError("");
  }

  function handleCycleSpeed() {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    const nextRate = SPEEDS[nextIdx].rate;
    speedRef.current = nextRate;

    if (hasAudioFile) {
      if (audioRef.current) audioRef.current.playbackRate = nextRate;
      return;
    }

    if (ttsStatus === "playing") {
      clearScheduledPause();
      if (selectedVoiceRef.current === CLOUD_VOICE_ID && cloudAudioRef.current) {
        const unit = units[unitIndexRef.current];
        cloudAudioRef.current.playbackRate = Math.min(
          1.8,
          Math.max(0.75, nextRate * (unit?.rateFactor || 1))
        );
      } else if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        ttsActiveRef.current = true;
        playUnitAt(unitIndexRef.current);
      }
    }
  }

  function handleVoiceChange(e) {
    const nextVoiceId = e.target.value;
    setSelectedVoiceId(nextVoiceId);
    selectedVoiceRef.current = nextVoiceId;

    if (!hasAudioFile && (ttsStatus === "playing" || ttsStatus === "loading")) {
      clearScheduledPause();
      stopCloudAudio();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      ttsActiveRef.current = true;
      playUnitAt(unitIndexRef.current);
    }
  }

  if (!hasAudioFile && (!ttsSupported || units.length === 0)) return null;

  const progressPct = hasAudioFile
    ? duration > 0
      ? Math.min(100, (currentTime / duration) * 100)
      : 0
    : units.length > 0 && ttsStatus !== "idle"
      ? Math.min(100, Math.round(((unitIndex + 1) / units.length) * 100))
      : 0;

  const isCurrentlyPlaying = hasAudioFile
    ? playing
    : ttsStatus === "playing" || ttsStatus === "loading";
  const isTtsActive = !hasAudioFile && ttsStatus !== "idle";
  const activeUnitLabel = isTtsActive ? units[unitIndex]?.label : "";

  return (
    <div
      aria-label="Pemutar audio artikel"
      className="notranslate mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-brand-outlineVariant/45 bg-brand-surfaceLow/60 px-3.5 py-2.5 text-xs transition-colors dark:bg-brand-surfaceLowest/80"
      translate="no"
    >
      {hasAudioFile && (
        <audio
          ref={audioRef}
          src={audioUrl}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setCurrentTime(0);
          }}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        />
      )}

      {/* Play / Pause Button */}
      <button
        type="button"
        onClick={hasAudioFile ? handleToggleFileAudio : handleToggleTts}
        aria-label={isCurrentlyPlaying ? "Jeda audio artikel" : "Dengarkan artikel"}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary text-white shadow-sm transition hover:bg-brand-primaryContainer"
      >
        {isCurrentlyPlaying ? (
          <Pause size={14} fill="currentColor" />
        ) : (
          <Play size={14} fill="currentColor" className="ml-0.5" />
        )}
      </button>

      {/* Label & Progress */}
      <div className="flex min-w-[170px] flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-brand-ink">
            {isCurrentlyPlaying ? (
              <Volume2 size={13} className="text-brand-primary" />
            ) : (
              <Headphones size={13} className="text-brand-primary" />
            )}
            <span>
              {hasAudioFile
                ? "Dengarkan Rekaman Berita"
                : activeUnitLabel
                  ? `Membaca: ${activeUnitLabel}`
                  : "Dengarkan Berita"}
            </span>
          </span>

          <span className="font-mono text-[10px] font-semibold text-brand-secondary tabular-nums">
            {hasAudioFile
              ? `${formatClock(currentTime)} / ${duration > 0 ? formatClock(duration) : "--:--"}`
              : statusError
                ? statusError
                : ttsStatus === "loading"
                  ? "Menyiapkan…"
                  : isTtsActive
                    ? `${progressPct}%`
                    : `~${readingTimeMinutes || 3} mnt`}
          </span>
        </div>

        {hasAudioFile ? (
          <input
            type="range"
            min="0"
            max={duration || 100}
            step="0.5"
            value={currentTime}
            onChange={handleSeekFile}
            aria-label="Posisi audio"
            className="h-1 w-full cursor-pointer appearance-none rounded-full bg-brand-outlineVariant/50 accent-brand-primary"
          />
        ) : (
          <div className="h-1 w-full overflow-hidden rounded-full bg-brand-outlineVariant/45">
            <div
              className="h-full rounded-full bg-brand-primary transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Controls: Voice selector (compact) + Speed + Optional Stop */}
      <div className="flex shrink-0 items-center gap-1.5">
        {!hasAudioFile && (
          <label className="relative inline-flex items-center">
            <Mic size={11} className="pointer-events-none absolute left-2 text-brand-primary" />
            <select
              value={selectedVoiceId}
              onChange={handleVoiceChange}
              aria-label="Pilih suara pembaca berita"
              title="Pilih gaya suara pembaca berita"
              className="max-w-[138px] cursor-pointer appearance-none truncate rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest py-1 pl-6 pr-3 text-[10px] font-semibold text-brand-ink outline-none transition hover:border-brand-primary focus:border-brand-primary"
            >
              {browserVoices.map((voice, idx) => {
                const key = voice.voiceURI || voice.name;
                return (
                  <option key={key} value={key}>
                    {formatShortVoiceLabel(voice, idx)}
                  </option>
                );
              })}
              <option value={CLOUD_VOICE_ID}>
                Suara Cloud ({targetLangPrefix.toUpperCase()})
              </option>
            </select>
          </label>
        )}

        <button
          type="button"
          onClick={handleCycleSpeed}
          title="Ubah kecepatan suara"
          className="rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest px-2.5 py-1 text-[10px] font-extrabold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
        >
          {currentSpeed.label}
        </button>

        {isTtsActive && (
          <button
            type="button"
            onClick={handleStopTts}
            aria-label="Hentikan pembacaan artikel"
            title="Hentikan pembacaan"
            className="flex h-6 w-6 items-center justify-center rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest text-brand-secondary transition hover:border-brand-primary hover:text-brand-primary"
          >
            <Square size={10} fill="currentColor" />
          </button>
        )}
      </div>
    </div>
  );
}
