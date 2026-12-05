import { useState } from 'react'
import {
  AudioWaveform,
  ChevronDown,
  Globe,
  Mic,
  MicOff,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
} from 'lucide-react'
import type { VoiceChapter, VoiceLanguage } from '../utils/voiceScripts'

interface VoiceBriefingDockProps {
  chapters: VoiceChapter[]
  language: VoiceLanguage
  isPlaying: boolean
  isPaused: boolean
  currentChapterIndex: number
  currentSentence: string
  customTitle: string | null
  speechRate: number
  isListening: boolean
  lastCommand: string
  recognitionSupported: boolean
  onSelectLanguage: (lang: VoiceLanguage) => void
  onTogglePlayPause: () => void
  onStop: () => void
  onPrev: () => void
  onNext: () => void
  onCycleSpeed: () => void
  onToggleListening: () => void
}

const SUPPORTED_COMMANDS = [
  '"start tour" / "వివరించు"',
  '"తెలుగు" / "english"',
  '"sales summary" / "revenue trend"',
  '"top categories" / "profit margin"',
  '"recommendations" / "explain python"',
  '"power bi" / "next" / "previous" / "stop"',
]

export function VoiceBriefingDock({
  chapters,
  language,
  isPlaying,
  isPaused,
  currentChapterIndex,
  currentSentence,
  customTitle,
  speechRate,
  isListening,
  lastCommand,
  recognitionSupported,
  onSelectLanguage,
  onTogglePlayPause,
  onStop,
  onPrev,
  onNext,
  onCycleSpeed,
  onToggleListening,
}: VoiceBriefingDockProps) {
  // Default minimized to compact floating orb on mobile (< 768px)
  const [minimized, setMinimized] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
  const [showCommandsTip, setShowCommandsTip] = useState(false)

  const currentChapter = chapters[currentChapterIndex]
  const chapterNum = String(currentChapterIndex + 1).padStart(2, '0')
  const totalNum = String(chapters.length).padStart(2, '0')
  const activelySpeaking = isPlaying && !isPaused

  if (minimized) {
    return (
      <div className="no-print fixed bottom-5 right-5 z-40">
        <button
          onClick={() => setMinimized(false)}
          style={{
            background: 'var(--dock-bg)',
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
          }}
          className="flex h-14 w-14 items-center justify-center rounded-full border shadow-2xl backdrop-blur-2xl transition hover:scale-105"
          title="Expand AI Voice Briefing HUD"
        >
          <AudioWaveform className={`h-6 w-6 ${activelySpeaking ? 'animate-pulse' : ''}`} />
        </button>
      </div>
    )
  }

  return (
    <div className="no-print fixed bottom-4 left-1/2 z-40 w-[96vw] max-w-4xl -translate-x-1/2">
      <div
        style={{
          background: 'var(--dock-bg)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        className="relative rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-2xl"
      >
        <div
          style={{ borderColor: 'var(--border-subtle)' }}
          className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b pb-2"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-4 items-end gap-0.5" aria-hidden="true">
              {[0, 0.15, 0.3, 0.1, 0.25].map((delay, idx) => (
                <span
                  key={idx}
                  style={{ animationDelay: `${delay}s`, background: 'var(--accent)' }}
                  className={`w-1 rounded-full transition-all ${
                    activelySpeaking ? 'eq-bar h-4' : 'h-1.5 opacity-40'
                  }`}
                />
              ))}
            </div>

            <span
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent)',
                background: 'var(--bg-card-inner)',
              }}
              className="rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium"
            >
              {customTitle
                ? `LIVE BRIEF · ${customTitle}`
                : `${chapterNum} / ${totalNum} · ${currentChapter?.shortTitle ?? 'Ready'}`}
            </span>

            {lastCommand && (
              <span
                style={{ color: 'var(--profit)' }}
                className="hidden rounded-full border border-current/30 px-2 py-0.5 font-mono text-[10px] sm:inline-block"
              >
                cmd: &ldquo;{lastCommand}&rdquo;
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* [ EN | తెలుగు ] Toggle */}
            <div
              style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card-inner)' }}
              className="flex items-center rounded-xl border p-0.5"
              role="group"
              aria-label="Voice Language"
            >
              <Globe style={{ color: 'var(--accent)' }} className="mx-1.5 h-3 w-3" />
              {(
                [
                  { id: 'en', label: 'EN' },
                  { id: 'te', label: 'తెలుగు' },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  onClick={() => onSelectLanguage(l.id)}
                  style={
                    language === l.id
                      ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                      : { color: 'var(--text-secondary)' }
                  }
                  className="rounded-lg px-2 py-0.5 text-[11px] font-semibold transition"
                >
                  {l.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setMinimized(true)}
              style={{ color: 'var(--text-secondary)' }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[10px] transition hover:opacity-80"
              title="Minimize to Orb"
            >
              <ChevronDown className="h-3.5 w-3.5" /> Minimize
            </button>
          </div>
        </div>

        {/* Live Captions */}
        <div
          style={{ background: 'var(--bg-card-inner)', color: 'var(--text-primary)' }}
          className="mb-3 min-h-[1.5rem] rounded-xl px-3 py-1.5 text-xs"
        >
          {currentSentence ? (
            <span className="line-clamp-2">{currentSentence}</span>
          ) : (
            <span style={{ color: 'var(--text-secondary)' }}>
              {language === 'te' ? (
                <>
                  ఆడియో టూర్ కోసం <strong style={{ color: 'var(--accent)' }}>Play</strong> నొక్కండి
                  లేదా <strong style={{ color: 'var(--accent)' }}>Voice Cmd</strong> క్లిక్ చేయండి.
                </>
              ) : (
                <>
                  Press <strong style={{ color: 'var(--accent)' }}>Play</strong> for the Studio
                  Audio Tour or click <strong style={{ color: 'var(--accent)' }}>Voice Cmd</strong>.
                </>
              )}
            </span>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={onPrev}
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              className="rounded-xl border p-2 transition hover:opacity-80"
              title="Previous Chapter"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              onClick={onTogglePlayPause}
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition hover:brightness-110"
              title={activelySpeaking ? 'Pause' : 'Play'}
            >
              {activelySpeaking ? (
                <>
                  <Pause className="h-4 w-4" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> {isPaused ? 'Resume' : 'Play'}
                </>
              )}
            </button>

            <button
              onClick={onNext}
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              className="rounded-xl border p-2 transition hover:opacity-80"
              title="Next Chapter"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              onClick={onStop}
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              className="rounded-xl border p-2 transition hover:opacity-80"
              title="Stop"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onCycleSpeed}
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              className="rounded-xl border px-2.5 py-1.5 font-mono text-[11px] transition hover:opacity-80"
              title="Cycle Playback Speed"
            >
              {speechRate.toFixed(2).replace(/\.00$/, '.0')}x
            </button>

            <div
              className="relative"
              onMouseEnter={() => setShowCommandsTip(true)}
              onMouseLeave={() => setShowCommandsTip(false)}
            >
              <button
                onClick={onToggleListening}
                disabled={!recognitionSupported}
                style={{
                  borderColor: isListening ? 'var(--loss)' : 'var(--accent)',
                  color: isListening ? 'var(--loss)' : 'var(--accent)',
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                  !recognitionSupported ? 'cursor-not-allowed opacity-40' : 'hover:opacity-90'
                }`}
              >
                {isListening ? (
                  <Mic className="h-3.5 w-3.5 animate-pulse" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" />
                )}
                <span>{isListening ? 'Listening...' : 'Voice Cmd'}</span>
              </button>

              {showCommandsTip && (
                <div
                  style={{
                    background: 'var(--dock-bg)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                  className="absolute bottom-11 right-0 w-72 rounded-xl border p-3 text-[11px] shadow-2xl backdrop-blur-xl"
                >
                  <div
                    style={{ color: 'var(--accent)' }}
                    className="mb-1.5 font-mono text-[10px] uppercase tracking-wider"
                  >
                    {recognitionSupported
                      ? `Voice Commands (${language === 'te' ? 'te-IN' : 'en-US'})`
                      : 'Voice Commands Unavailable'}
                  </div>
                  <ul
                    style={{ color: 'var(--text-secondary)' }}
                    className="space-y-1 font-mono text-[10px]"
                  >
                    {SUPPORTED_COMMANDS.map((c) => (
                      <li key={c}>• {c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
