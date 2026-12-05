import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { TelemetryData } from '../types/telemetry'
import {
  generateQuickChipScript,
  generateStandupScript,
  generateVoiceChapters,
  type QuickChipKey,
  type VoiceChapter,
  type VoiceLanguage,
} from '../utils/voiceScripts'

interface SpeechRecognitionAlternative {
  transcript: string
}

interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative
  isFinal: boolean
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResult>
}

interface SpeechRecognitionLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike
    webkitSpeechRecognition?: new () => SpeechRecognitionLike
  }
}

function pickBestVoiceForLang(
  voices: SpeechSynthesisVoice[],
  lang: VoiceLanguage
): SpeechSynthesisVoice | null {
  if (!voices.length) return null
  if (lang === 'te') {
    return (
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith('te') ||
          v.name.toLowerCase().includes('telugu') ||
          v.name.includes('తెలుగు')
      ) ?? null
    )
  }
  const enVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'))
  return (
    enVoices.find((v) => v.name.toLowerCase().includes('andrew')) ??
    enVoices.find((v) => v.name.toLowerCase().includes('natural')) ??
    enVoices[0] ??
    voices[0]
  )
}

export function useVoiceBriefing({ telemetry }: { telemetry: TelemetryData }) {
  const [language, setLanguage] = useState<VoiceLanguage>('en')

  const chapters: VoiceChapter[] = useMemo(
    () => generateVoiceChapters(telemetry, language),
    [telemetry, language]
  )

  const [isPlaying, setIsPlaying] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0)
  const [currentSentence, setCurrentSentence] = useState('')
  const [customTitle, setCustomTitle] = useState<string | null>(null)
  const [speechRate, setSpeechRate] = useState<number>(1.0)
  const [allVoices, setAllVoices] = useState<SpeechSynthesisVoice[]>([])
  const [isListening, setIsListening] = useState(false)
  const [lastCommand, setLastCommand] = useState<string>('')
  const [recognitionSupported, setRecognitionSupported] = useState(false)

  // Strict single-Audio-instance controller + next-chapter preloader
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const preloadRef = useRef<HTMLAudioElement | null>(null)
  const activeRunIdRef = useRef(0)
  const advanceTimerRef = useRef<number | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const isListeningRef = useRef(false)

  const synthSupported = typeof window !== 'undefined' && 'speechSynthesis' in window

  useEffect(() => {
    setRecognitionSupported(
      typeof window !== 'undefined' &&
        Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
    )
  }, [])

  useEffect(() => {
    if (!synthSupported) return
    const load = () => {
      const list = window.speechSynthesis.getVoices()
      if (list.length) setAllVoices(list)
    }
    load()
    window.speechSynthesis.onvoiceschanged = load
    return () => {
      window.speechSynthesis.onvoiceschanged = null
    }
  }, [synthSupported])

  const stopAllAudio = useCallback(() => {
    activeRunIdRef.current += 1
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current)
      advanceTimerRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.onplay = null
      audioRef.current.onpause = null
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    if (synthSupported) {
      window.speechSynthesis.cancel()
    }
  }, [synthSupported])

  useEffect(() => {
    const onUnload = () => stopAllAudio()
    window.addEventListener('beforeunload', onUnload)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      stopAllAudio()
      recognitionRef.current?.stop()
    }
  }, [stopAllAudio])

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [])

  const preloadNextChapter = useCallback((chapterIdx: number, langToUse: VoiceLanguage) => {
    if (chapterIdx + 1 >= 6) return
    const pre = preloadRef.current ?? new Audio()
    pre.preload = 'auto'
    pre.src = `./assets/voice/${langToUse}/chapter_${chapterIdx + 1}.mp3`
    pre.load()
    preloadRef.current = pre
  }, [])

  // Dynamic fallback ONLY for ad-hoc filtered Click-to-Explain cards (single clean utterance)
  const speakSingleUtterance = useCallback(
    (fullText: string, rateToUse: number, langToUse: VoiceLanguage, onDone: () => void) => {
      if (!synthSupported) {
        onDone()
        return
      }
      const runId = activeRunIdRef.current
      const voice = pickBestVoiceForLang(allVoices, langToUse)

      setCurrentSentence(fullText)
      setIsPlaying(true)
      setIsPaused(false)

      const utt = new SpeechSynthesisUtterance(fullText)
      utt.lang = langToUse === 'te' ? 'te-IN' : 'en-US'
      if (voice) utt.voice = voice
      utt.rate = rateToUse
      utt.pitch = 1.0

      utt.onend = () => {
        if (activeRunIdRef.current === runId) onDone()
      }
      utt.onerror = () => {
        if (activeRunIdRef.current === runId) onDone()
      }
      window.speechSynthesis.speak(utt)
    },
    [allVoices, synthSupported]
  )

  const playSingletonMp3 = useCallback(
    (
      url: string,
      caption: string,
      rateToUse: number,
      onEndedCallback: () => void,
      onErrorFallback: () => void
    ) => {
      const runId = activeRunIdRef.current
      const audio = audioRef.current ?? new Audio()
      audioRef.current = audio

      audio.pause()
      audio.currentTime = 0
      audio.src = url
      audio.playbackRate = rateToUse
      setCurrentSentence(caption)

      audio.onplay = () => {
        if (activeRunIdRef.current !== runId) return
        setIsPlaying(true)
        setIsPaused(false)
      }
      audio.onpause = () => {
        if (activeRunIdRef.current !== runId) return
        if (!audio.ended) setIsPaused(true)
      }
      audio.onended = () => {
        if (activeRunIdRef.current !== runId) return
        onEndedCallback()
      }
      audio.onerror = () => {
        if (activeRunIdRef.current !== runId) return
        onErrorFallback()
      }

      void audio.play().catch(() => {
        if (activeRunIdRef.current !== runId) return
        onErrorFallback()
      })
    },
    []
  )

  const speakCustom = useCallback(
    (sentences: string[], title = 'Executive Brief', sectionId?: string, slot?: string) => {
      if (!sentences.length) return
      stopAllAudio()
      const runId = activeRunIdRef.current
      const fullText = sentences.join(' ')

      setCustomTitle(title)
      if (sectionId) scrollToSection(sectionId)

      const finish = () => {
        if (activeRunIdRef.current !== runId) return
        setIsPlaying(false)
        setIsPaused(false)
        setCustomTitle(null)
      }

      if (slot) {
        const url = `./assets/voice/${language}/${slot}.mp3`
        playSingletonMp3(url, fullText, speechRate, finish, () => {
          speakSingleUtterance(fullText, speechRate, language, finish)
        })
        return
      }

      speakSingleUtterance(fullText, speechRate, language, finish)
    },
    [language, playSingletonMp3, scrollToSection, speakSingleUtterance, speechRate, stopAllAudio]
  )

  const speakChapter = useCallback(
    (chapterIdx: number, rateOverride?: number, langOverride?: VoiceLanguage) => {
      const langToUse = langOverride ?? language
      const activeChapters = generateVoiceChapters(telemetry, langToUse)
      if (chapterIdx < 0 || chapterIdx >= activeChapters.length) return

      stopAllAudio()
      const runId = activeRunIdRef.current
      const chapter = activeChapters[chapterIdx]
      const rateToUse = rateOverride ?? speechRate
      const fullCaption = chapter.sentences.join(' ')

      setCustomTitle(null)
      setCurrentChapterIndex(chapterIdx)
      scrollToSection(chapter.sectionId)
      preloadNextChapter(chapterIdx, langToUse)

      const advance = () => {
        if (activeRunIdRef.current !== runId) return
        if (chapterIdx + 1 < activeChapters.length) {
          advanceTimerRef.current = window.setTimeout(() => {
            if (activeRunIdRef.current === runId) {
              speakChapter(chapterIdx + 1, rateToUse, langToUse)
            }
          }, 400)
        } else {
          setIsPlaying(false)
          setIsPaused(false)
          setCurrentSentence(
            langToUse === 'te' ? 'ఎగ్జిక్యూటివ్ బ్రీఫింగ్ పూర్తయింది.' : 'Executive Briefing complete.'
          )
        }
      }

      const url = `./assets/voice/${langToUse}/chapter_${chapterIdx}.mp3`
      playSingletonMp3(url, fullCaption, rateToUse, advance, () => {
        speakSingleUtterance(fullCaption, rateToUse, langToUse, advance)
      })
    },
    [
      language,
      playSingletonMp3,
      preloadNextChapter,
      scrollToSection,
      speakSingleUtterance,
      speechRate,
      stopAllAudio,
      telemetry,
    ]
  )

  const startTour = useCallback(() => speakChapter(0), [speakChapter])

  const stop = useCallback(() => {
    stopAllAudio()
    setIsPlaying(false)
    setIsPaused(false)
    setCustomTitle(null)
    setCurrentSentence('')
  }, [stopAllAudio])

  const togglePlayPause = useCallback(() => {
    if (!isPlaying) {
      speakChapter(currentChapterIndex)
      return
    }
    if (audioRef.current && audioRef.current.currentSrc) {
      if (isPaused) {
        void audioRef.current.play()
        setIsPaused(false)
      } else {
        audioRef.current.pause()
        setIsPaused(true)
      }
      return
    }
    if (!synthSupported) return
    if (isPaused) {
      window.speechSynthesis.resume()
      setIsPaused(false)
    } else {
      window.speechSynthesis.pause()
      setIsPaused(true)
    }
  }, [currentChapterIndex, isPaused, isPlaying, speakChapter, synthSupported])

  const nextChapter = useCallback(() => {
    speakChapter(Math.min(chapters.length - 1, currentChapterIndex + 1))
  }, [chapters.length, currentChapterIndex, speakChapter])

  const prevChapter = useCallback(() => {
    speakChapter(Math.max(0, currentChapterIndex - 1))
  }, [currentChapterIndex, speakChapter])

  const cycleSpeed = useCallback(() => {
    const speeds = [0.9, 1.0, 1.15]
    const nextSpeed = speeds[(speeds.indexOf(speechRate) + 1) % speeds.length]
    setSpeechRate(nextSpeed)
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed
    }
  }, [speechRate])

  const switchLanguage = useCallback(
    (nextLang: VoiceLanguage) => {
      if (nextLang === language) return
      setLanguage(nextLang)
      if (isPlaying) {
        speakChapter(currentChapterIndex, speechRate, nextLang)
      }
    },
    [currentChapterIndex, isPlaying, language, speakChapter, speechRate]
  )

  const handleVoiceCommand = useCallback(
    (rawTranscript: string) => {
      const cmd = rawTranscript.toLowerCase().trim()
      if (!cmd) return
      setLastCommand(cmd)

      if (cmd.includes('తెలుగు') || cmd.includes('telugu')) {
        setLanguage('te')
        speakChapter(currentChapterIndex, speechRate, 'te')
        return
      }
      if (cmd.includes('english') || cmd.includes('ఇంగ్లీష్')) {
        setLanguage('en')
        speakChapter(currentChapterIndex, speechRate, 'en')
        return
      }

      const chipSlotMap: Record<QuickChipKey, string> = {
        'Revenue Story': 'chip_revenue',
        'Top Performers': 'chip_performers',
        'Margin Health': 'chip_margin',
        'Growth Strategy': 'chip_strategy',
      }

      if (
        cmd.includes('start tour') ||
        cmd.includes('explain project') ||
        cmd.includes('play') ||
        cmd.includes('వివరించు')
      ) {
        speakChapter(0)
      } else if (cmd.includes('sales summary')) {
        speakCustom(generateStandupScript(telemetry, language), 'Sales Summary', 'analytics', 'standup')
      } else if (cmd.includes('top categories')) {
        speakCustom(
          generateQuickChipScript('Top Performers', telemetry, language),
          'Top Categories',
          'analytics',
          chipSlotMap['Top Performers']
        )
      } else if (cmd.includes('revenue trend')) {
        speakCustom(
          generateQuickChipScript('Revenue Story', telemetry, language),
          'Revenue Trend',
          'analytics',
          chipSlotMap['Revenue Story']
        )
      } else if (cmd.includes('profit margin')) {
        speakCustom(
          generateQuickChipScript('Margin Health', telemetry, language),
          'Profit Margin',
          'analytics',
          chipSlotMap['Margin Health']
        )
      } else if (cmd.includes('recommendations')) {
        speakCustom(
          generateQuickChipScript('Growth Strategy', telemetry, language),
          'Recommendations',
          'action-center',
          chipSlotMap['Growth Strategy']
        )
      } else if (cmd.includes('explain python') || cmd.includes('python') || cmd.includes('పైథాన్')) {
        speakChapter(2)
      } else if (cmd.includes('explain excel') || cmd.includes('excel') || cmd.includes('ఎక్సెల్')) {
        speakChapter(3)
      } else if (cmd.includes('power bi') || cmd.includes('dashboard') || cmd.includes('పవర్ బిఐ')) {
        speakChapter(4)
      } else if (cmd.includes('read insights') || cmd.includes('insights') || cmd.includes('ఇన్సైట్స్')) {
        speakChapter(5)
      } else if (cmd.includes('next') || cmd.includes('తర్వాత')) {
        nextChapter()
      } else if (cmd.includes('previous') || cmd.includes('back') || cmd.includes('వెనుక')) {
        prevChapter()
      } else if (cmd.includes('pause') || cmd.includes('stop') || cmd.includes('mute') || cmd.includes('ఆపు')) {
        stop()
      }
    },
    [
      currentChapterIndex,
      language,
      nextChapter,
      prevChapter,
      speakChapter,
      speakCustom,
      speechRate,
      stop,
      telemetry,
    ]
  )

  const toggleListening = useCallback(() => {
    if (!recognitionSupported) return
    if (isListeningRef.current) {
      isListeningRef.current = false
      setIsListening(false)
      recognitionRef.current?.stop()
      return
    }

    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Ctor) return

    const rec = new Ctor()
    rec.continuous = true
    rec.interimResults = false
    rec.lang = language === 'te' ? 'te-IN' : 'en-US'

    rec.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1]
      if (last && last[0]?.transcript) {
        handleVoiceCommand(last[0].transcript)
      }
    }
    rec.onerror = () => {
      isListeningRef.current = false
      setIsListening(false)
    }
    rec.onend = () => {
      if (isListeningRef.current) {
        try {
          rec.start()
        } catch {
          isListeningRef.current = false
          setIsListening(false)
        }
      }
    }

    recognitionRef.current = rec
    isListeningRef.current = true
    setIsListening(true)
    rec.start()
  }, [handleVoiceCommand, language, recognitionSupported])

  const activeSectionId =
    isPlaying && !customTitle ? chapters[currentChapterIndex]?.sectionId ?? null : null

  return {
    chapters,
    language,
    setLanguage: switchLanguage,
    isPlaying,
    isPaused,
    currentChapterIndex,
    currentSentence,
    customTitle,
    speechRate,
    isListening,
    lastCommand,
    recognitionSupported,
    activeSectionId,
    startTour,
    stop,
    togglePlayPause,
    nextChapter,
    prevChapter,
    cycleSpeed,
    toggleListening,
    speakChapter,
    speakCustom,
  }
}
