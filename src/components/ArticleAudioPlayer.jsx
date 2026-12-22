"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Headphones, Play, Pause, Square, Volume2 } from "lucide-react";

function formatClock(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function splitSpeechChunks(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks = [];
  let current = "";

  for (const s of sentences) {
    if (!current) {
      current = s;
    } else if (current.length + 1 + s.length <= 220) {
      current = `${current} ${s}`;
    } else {
      chunks.push(current);
      current = s;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

const SPEEDS = [1, 1.25, 1.5];

export default function ArticleAudioPlayer({
  audioUrl = "",
  title = "",
  spokenText = "",
  readingTimeMinutes = 3,
  language = "id",
}) {
  const hasAudioFile = Boolean(String(audioUrl || "").trim());
  const audioRef = useRef(null);

  // Audio file mode state
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(0);

  // Web Speech API fallback state
  const [ttsSupported, setTtsSupported] = useState(false);
  const [ttsStatus, setTtsStatus] = useState("idle"); // idle | playing | paused
  const [chunkIndex, setChunkIndex] = useState(0);
  const ttsActiveRef = useRef(false);
  const chunks = useMemo(() => {
    if (hasAudioFile) return [];
    const combined = [title, spokenText].filter(Boolean).join(". ");
    return splitSpeechChunks(combined);
  }, [hasAudioFile, title, spokenText]);

  const playbackRate = SPEEDS[speedIdx] || 1;

  useEffect(() => {
    if (hasAudioFile) return;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      setTtsSupported(chunks.length > 0);
    }
  }, [hasAudioFile, chunks.length]);

  // Cleanup speech or audio on unmount / navigation
  useEffect(() => {
    return () => {
      ttsActiveRef.current = false;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {}
      }
    };
  }, []);

  // Sync audio playbackRate
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  function speakChunkAt(idx, rateOverride) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (idx >= chunks.length) {
      ttsActiveRef.current = false;
      setTtsStatus("idle");
      setChunkIndex(0);
      return;
    }

    const synth = window.speechSynthesis;
    const utter = new SpeechSynthesisUtterance(chunks[idx]);
    const targetLang = language === "en" ? "en-US" : "id-ID";
    utter.lang = targetLang;
    utter.rate = rateOverride || playbackRate;

    const voices = synth.getVoices?.() || [];
    const matchedVoice =
      voices.find((v) => v.lang?.toLowerCase().startsWith(targetLang.toLowerCase())) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith(language === "en" ? "en" : "id"));
    if (matchedVoice) utter.voice = matchedVoice;

    utter.onend = () => {
      if (!ttsActiveRef.current) return;
      const next = idx + 1;
      setChunkIndex(next);
      speakChunkAt(next, rateOverride || playbackRate);
    };

    utter.onerror = () => {
      ttsActiveRef.current = false;
      setTtsStatus("idle");
    };

    synth.speak(utter);
  }

  function handleToggleFileAudio() {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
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
    if (!ttsSupported || typeof window === "undefined") return;
    const synth = window.speechSynthesis;

    if (ttsStatus === "playing") {
      synth.pause();
      setTtsStatus("paused");
      return;
    }

    if (ttsStatus === "paused") {
      synth.resume();
      setTtsStatus("playing");
      return;
    }

    synth.cancel();
    ttsActiveRef.current = true;
    setChunkIndex(0);
    setTtsStatus("playing");
    speakChunkAt(0, playbackRate);
  }

  function handleStopTts() {
    ttsActiveRef.current = false;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setTtsStatus("idle");
    setChunkIndex(0);
  }

  function handleCycleSpeed() {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    const nextRate = SPEEDS[nextIdx];
    if (!hasAudioFile && ttsStatus === "playing" && typeof window !== "undefined") {
      window.speechSynthesis.cancel();
      ttsActiveRef.current = true;
      speakChunkAt(chunkIndex, nextRate);
    }
  }

  // If no custom audio file and browser doesn't support SpeechSynthesis, hide gracefully
  if (!hasAudioFile && !ttsSupported) return null;

  const progressPct = hasAudioFile
    ? duration > 0
      ? Math.min(100, (currentTime / duration) * 100)
      : 0
    : chunks.length > 0 && ttsStatus !== "idle"
      ? Math.min(100, Math.round(((chunkIndex + 1) / chunks.length) * 100))
      : 0;

  const isCurrentlyPlaying = hasAudioFile ? playing : ttsStatus === "playing";
  const isTtsActive = !hasAudioFile && ttsStatus !== "idle";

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
      <div className="flex min-w-[160px] flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-brand-ink">
            {isCurrentlyPlaying ? (
              <Volume2 size={13} className="text-brand-primary" />
            ) : (
              <Headphones size={13} className="text-brand-primary" />
            )}
            <span>{hasAudioFile ? "Dengarkan Rekaman Berita" : "Dengarkan Artikel"}</span>
          </span>

          <span className="font-mono text-[10px] font-semibold text-brand-secondary tabular-nums">
            {hasAudioFile
              ? `${formatClock(currentTime)} / ${duration > 0 ? formatClock(duration) : "--:--"}`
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

      {/* Controls: Speed + Optional Stop */}
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleCycleSpeed}
          title="Ubah kecepatan suara"
          className="rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest px-2.5 py-1 text-[10px] font-extrabold text-brand-ink transition hover:border-brand-primary hover:text-brand-primary"
        >
          {playbackRate}x
        </button>

        {isTtsActive && (
          <button
            type="button"
            onClick={handleStopTts}
            aria-label="Hentikan suara"
            title="Berhenti"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-outlineVariant/50 bg-brand-surfaceLowest text-brand-secondary transition hover:border-red-500 hover:text-red-600"
          >
            <Square size={10} fill="currentColor" />
          </button>
        )}
      </div>
    </div>
  );
}
