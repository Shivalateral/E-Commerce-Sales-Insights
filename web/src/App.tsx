import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  BarChart3,
  Download,
  Github,
  Lightbulb,
  Menu,
  Play,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import rawTelemetry from './data/telemetry.json'
import type { TelemetryData } from './types/telemetry'
import { SpatialCanvas, type ThemeKey } from './components/SpatialCanvas'
import { SpotlightCard } from './components/SpotlightCard'
import { AnalyticsDeck } from './components/AnalyticsDeck'
import { PipelineSection } from './components/PipelineSection'
import { PowerBiShowcase } from './components/PowerBiShowcase'
import { ActionCenter } from './components/ActionCenter'
import { VoiceBriefingDock } from './components/VoiceBriefingDock'
import { useVoiceBriefing } from './hooks/useVoiceBriefing'
import { formatCountForSpeech, formatMoneyForSpeech } from './utils/voiceScripts'

const telemetry = rawTelemetry as TelemetryData

const THEMES: { id: ThemeKey; label: string }[] = [
  { id: 'onyx-gold', label: 'Onyx Gold' },
  { id: 'emerald-vault', label: 'Emerald Vault' },
  { id: 'alabaster', label: 'Alabaster' },
]

const NAV_LINKS = [
  { href: '#hero', label: 'Overview' },
  { href: '#analytics', label: 'Analytics' },
  { href: '#pipeline-python', label: 'Pipeline' },
  { href: '#powerbi', label: 'Power BI' },
  { href: '#action-center', label: 'Action Center' },
  { href: '#insights', label: 'Insights' },
]

function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
}: {
  value: number
  prefix?: string
  suffix?: string
  decimals?: number
}) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const duration = 850
    const startTime = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(value * eased)
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [value])

  const formatted =
    decimals > 0
      ? display.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(display).toLocaleString()

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

export function App() {
  const [theme, setTheme] = useState<ThemeKey>('onyx-gold')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const voice = useVoiceBriefing({ telemetry })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  const handleDeepDiveSales = () => {
    const el = document.getElementById('analytics')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    voice.speakChapter(1)
  }

  const heroKpis = [
    {
      label: 'Total Revenue',
      value: (
        <AnimatedNumber
          value={telemetry.kpis.totalSales / 1_000_000}
          prefix="$"
          suffix="M"
          decimals={2}
        />
      ),
      sub: `$${telemetry.kpis.totalSales.toLocaleString()}`,
      color: 'var(--accent)',
      speech:
        voice.language === 'te'
          ? [
              `మొత్తం ఆదాయం ${formatMoneyForSpeech(telemetry.kpis.totalSales, 'te')}. ${formatCountForSpeech(telemetry.kpis.totalOrders, 'te')} ఆర్డర్ల ద్వారా ఇది సాధించబడింది.`,
            ]
          : [
              `Total Revenue stands at ${formatMoneyForSpeech(telemetry.kpis.totalSales)} across ${formatCountForSpeech(telemetry.kpis.totalOrders)} orders.`,
            ],
    },
    {
      label: 'Net Profit',
      value: (
        <AnimatedNumber
          value={telemetry.kpis.totalProfit / 1_000_000}
          prefix="$"
          suffix="M"
          decimals={2}
        />
      ),
      sub: `Margin: ${telemetry.kpis.profitMarginPct}%`,
      color: 'var(--profit)',
      speech:
        voice.language === 'te'
          ? [
              `నికర లాభం ${formatMoneyForSpeech(telemetry.kpis.totalProfit, 'te')}, లాభ మార్జిన్ ${telemetry.kpis.profitMarginPct} శాతం.`,
            ]
          : [
              `Net Profit reached ${formatMoneyForSpeech(telemetry.kpis.totalProfit)} at an ${telemetry.kpis.profitMarginPct} percent profit margin.`,
            ],
    },
    {
      label: 'Total Orders',
      value: <AnimatedNumber value={telemetry.kpis.totalOrders} />,
      sub: `Avg Order: $${telemetry.kpis.averageOrderValue.toFixed(2)}`,
      color: 'var(--text-primary)',
      speech:
        voice.language === 'te'
          ? [
              `మొత్తం ఆర్డర్లు ${telemetry.kpis.totalOrders.toLocaleString()}, సగటు ఆర్డర్ విలువ ${formatMoneyForSpeech(telemetry.kpis.averageOrderValue, 'te')}.`,
            ]
          : [
              `The platform tracks ${telemetry.kpis.totalOrders.toLocaleString()} orders with an average order value of ${formatMoneyForSpeech(telemetry.kpis.averageOrderValue)}.`,
            ],
    },
    {
      label: 'Loss Exposure',
      value: <AnimatedNumber value={telemetry.kpis.lossRatePct} suffix="%" decimals={2} />,
      sub: `${telemetry.kpis.lossOrdersCount.toLocaleString()} loss-making orders`,
      color: 'var(--loss)',
      speech:
        voice.language === 'te'
          ? [
              `నష్ట శాతం ${telemetry.kpis.lossRatePct} శాతం. మొత్తం ${telemetry.kpis.lossOrdersCount.toLocaleString()} ఆర్డర్లు నష్టాన్ని చూపాయి.`,
            ]
          : [
              `Loss exposure is ${telemetry.kpis.lossRatePct} percent, representing ${telemetry.kpis.lossOrdersCount.toLocaleString()} unprofitable transactions.`,
            ],
    },
  ]

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-32">
      <SpatialCanvas theme={theme} isVoiceActive={voice.isPlaying && !voice.isPaused} />

      {/* Navbar: Single-row Desktop / Hamburger Drawer Mobile */}
      <header className="no-print sticky top-3 z-30 mx-auto w-[96%] max-w-7xl">
        <nav className="glass-card rounded-2xl px-4 py-2.5 md:px-6">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Pulsing emerald dot + SHIVA ANALYTICS */}
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-[#10B981] shadow-[0_0_12px_#10B981]" />
              <span className="font-mono text-xs font-bold tracking-[0.18em] md:text-sm">
                SHIVA ANALYTICS
              </span>
            </div>

            {/* Center: Smooth-scroll Links (Desktop) */}
            <div
              style={{ color: 'var(--text-secondary)' }}
              className="hidden items-center gap-5 text-xs font-medium lg:flex"
            >
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="transition hover:text-[var(--accent)]"
                >
                  {link.label}
                </a>
              ))}
            </div>

            {/* Right: Theme Switcher + Download Sales Brief + GitHub Repo (Desktop) */}
            <div className="hidden items-center gap-2 md:flex">
              <div
                style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card-inner)' }}
                className="flex items-center rounded-xl border p-0.5"
                role="group"
                aria-label="Theme Switcher"
              >
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id)}
                    style={
                      theme === t.id
                        ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                        : { color: 'var(--text-secondary)' }
                    }
                    className="rounded-lg px-2.5 py-1 text-[11px] font-semibold transition"
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => window.print()}
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition hover:border-[var(--accent)]"
              >
                <Download style={{ color: 'var(--accent)' }} className="h-3.5 w-3.5" />
                <span>Download Sales Brief</span>
              </button>

              <a
                href="https://github.com/Shivalateral/E-Commerce-Sales-Insights"
                target="_blank"
                rel="noreferrer"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition hover:border-[var(--accent)]"
              >
                <Github style={{ color: 'var(--accent)' }} className="h-3.5 w-3.5" />
                <span>GitHub Repo</span>
              </a>
            </div>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              className="inline-flex items-center justify-center rounded-xl border p-2 md:hidden"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div
              style={{ borderColor: 'var(--border-subtle)' }}
              className="mt-3 space-y-3 border-t pt-3 md:hidden"
            >
              <div className="flex flex-wrap gap-3 text-xs font-medium">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    style={{ color: 'var(--text-secondary)' }}
                    className="hover:text-[var(--accent)]"
                  >
                    {link.label}
                  </a>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id)}
                    style={
                      theme === t.id
                        ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                        : { borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }
                    }
                    className="rounded-lg border border-transparent px-2.5 py-1 text-[11px] font-semibold"
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false)
                    window.print()
                  }}
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium"
                >
                  <Download style={{ color: 'var(--accent)' }} className="h-3.5 w-3.5" />
                  Download Sales Brief
                </button>
                <a
                  href="https://github.com/Shivalateral/E-Commerce-Sales-Insights"
                  target="_blank"
                  rel="noreferrer"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium"
                >
                  <Github style={{ color: 'var(--accent)' }} className="h-3.5 w-3.5" />
                  GitHub Repo
                </a>
              </div>
            </div>
          )}
        </nav>
      </header>

      <main className="relative z-10 mx-auto mt-8 flex w-[95%] max-w-7xl flex-col gap-10">
        {/* Hero Command Center */}
        <section
          id="hero"
          className={`glass-card relative overflow-hidden rounded-3xl p-6 md:p-10 ${
            voice.activeSectionId === 'hero' ? 'voice-section-active' : ''
          }`}
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="relative z-10"
          >
            <div
              style={{
                borderColor: 'var(--border-subtle)',
                background: 'var(--bg-card-inner)',
                color: 'var(--accent)',
              }}
              className="mb-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-[11px] uppercase tracking-wider"
            >
              <Sparkles className="h-3.5 w-3.5" />
              SHIVA ANALYTICS · {telemetry.metadata.datasetName}
            </div>

            <h1 className="max-w-4xl text-3xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              E-Commerce Sales Insights{' '}
              <span style={{ color: 'var(--accent)' }}>Executive Platform</span>
            </h1>

            <p
              style={{ color: 'var(--text-secondary)' }}
              className="mt-4 max-w-2xl text-sm leading-relaxed md:text-base"
            >
              End-to-end revenue, margin, and fulfillment intelligence across{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {telemetry.metadata.rowCount.toLocaleString()}
              </strong>{' '}
              transactions—engineered in Python, validated in Excel, and visualized in Power BI.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="no-print mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={voice.startTour}
                style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
                className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-lg transition hover:scale-[1.02] hover:brightness-110"
              >
                <Play className="h-4 w-4 fill-current" />
                Launch AI Voice Tour
              </button>

              <button
                onClick={handleDeepDiveSales}
                style={{
                  borderColor: 'var(--border-subtle)',
                  background: 'var(--bg-card-inner)',
                  color: 'var(--text-primary)',
                }}
                className="inline-flex items-center gap-2 rounded-2xl border px-5 py-3 text-sm font-semibold transition hover:border-[var(--accent)]"
              >
                <BarChart3 style={{ color: 'var(--accent)' }} className="h-4 w-4" />
                Deep-Dive Sales Insights
              </button>
            </div>

            {/* Rolling KPI Grid with Click-to-Explain */}
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {heroKpis.map((item) => (
                <SpotlightCard key={item.label} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div
                        style={{ color: 'var(--text-secondary)' }}
                        className="font-mono text-[11px] uppercase tracking-wider"
                      >
                        {item.label}
                      </div>
                      <div
                        style={{ color: item.color }}
                        className="mt-1 font-mono text-2xl font-bold md:text-3xl"
                      >
                        {item.value}
                      </div>
                      <div
                        style={{ color: 'var(--text-secondary)' }}
                        className="mt-1 font-mono text-[11px]"
                      >
                        {item.sub}
                      </div>
                    </div>
                    <button
                      onClick={() => voice.speakCustom(item.speech, item.label)}
                      style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
                      className="no-print rounded-lg border p-1.5 transition hover:opacity-80"
                      title={`Explain ${item.label}`}
                      aria-label={`Explain ${item.label}`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </SpotlightCard>
              ))}
            </div>
          </motion.div>
        </section>

        {/* Cross-Filtered Analytics Deck */}
        <AnalyticsDeck
          telemetry={telemetry}
          language={voice.language}
          isActiveVoiceSection={voice.activeSectionId === 'analytics'}
          onSpeak={voice.speakCustom}
        />

        {/* Engineering Pipeline */}
        <PipelineSection
          codeSnippets={telemetry.codeSnippets}
          activeVoiceSection={voice.activeSectionId}
        />

        {/* Power BI Executive Showcase */}
        <PowerBiShowcase
          dashboards={telemetry.dashboards}
          isActiveVoiceSection={voice.activeSectionId === 'powerbi'}
        />

        {/* Sales Manager Action Center */}
        <ActionCenter
          telemetry={telemetry}
          language={voice.language}
          onSpeak={voice.speakCustom}
        />

        {/* Strategic Business Insights */}
        <section
          id="insights"
          className={`glass-card relative z-10 rounded-3xl p-6 md:p-8 ${
            voice.activeSectionId === 'insights' ? 'voice-section-active' : ''
          }`}
        >
          <div className="mb-6 flex items-center gap-3">
            <div
              style={{ background: 'var(--bg-card-inner)', color: 'var(--accent)' }}
              className="flex h-10 w-10 items-center justify-center rounded-xl"
            >
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <span
                style={{ color: 'var(--accent)' }}
                className="font-mono text-xs uppercase tracking-[0.2em]"
              >
                04 // STRATEGIC TELEMETRY
              </span>
              <h2 className="text-2xl font-bold md:text-3xl">Automated Executive Insights</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {telemetry.autoInsights.map((ins) => (
              <SpotlightCard key={ins.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ color: 'var(--accent)' }}
                      className="font-mono text-[10px] uppercase tracking-wider"
                    >
                      {ins.tag}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        style={{ color: 'var(--secondary)' }}
                        className="rounded-lg bg-black/10 px-2 py-0.5 font-mono text-xs font-bold"
                      >
                        {ins.metric}
                      </span>
                      <button
                        onClick={() =>
                          voice.speakCustom(
                            [ins.title, ins.detail, `Recommended action: ${ins.recommendation}`],
                            ins.tag
                          )
                        }
                        style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
                        className="no-print rounded-lg border p-1 transition hover:opacity-80"
                        title="Explain this insight"
                        aria-label={`Explain ${ins.title}`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="mt-2 text-base font-semibold">{ins.title}</h3>
                  <p
                    style={{ color: 'var(--text-secondary)' }}
                    className="mt-2 text-xs leading-relaxed"
                  >
                    {ins.detail}
                  </p>
                </div>
                <div
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--profit)' }}
                  className="mt-4 border-t pt-3 text-[11px]"
                >
                  <strong className="font-mono uppercase">Action:</strong> {ins.recommendation}
                </div>
              </SpotlightCard>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          className="flex flex-col items-center justify-between gap-2 border-t py-6 text-xs sm:flex-row"
        >
          <div className="flex items-center gap-2 font-mono">
            <Activity style={{ color: 'var(--accent)' }} className="h-3.5 w-3.5" />
            <span>
              SHIVA ANALYTICS · Engineered by{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                Kistipati Shiva Prasad Reddy
              </strong>
            </span>
          </div>
          <a
            href="https://github.com/Shivalateral"
            target="_blank"
            rel="noreferrer"
            style={{ color: 'var(--accent)' }}
            className="font-mono hover:underline"
          >
            github.com/Shivalateral
          </a>
        </footer>
      </main>

      {/* AI Voice HUD */}
      <VoiceBriefingDock
        chapters={voice.chapters}
        language={voice.language}
        isPlaying={voice.isPlaying}
        isPaused={voice.isPaused}
        currentChapterIndex={voice.currentChapterIndex}
        currentSentence={voice.currentSentence}
        customTitle={voice.customTitle}
        speechRate={voice.speechRate}
        isListening={voice.isListening}
        lastCommand={voice.lastCommand}
        recognitionSupported={voice.recognitionSupported}
        onSelectLanguage={voice.setLanguage}
        onTogglePlayPause={voice.togglePlayPause}
        onStop={voice.stop}
        onPrev={voice.prevChapter}
        onNext={voice.nextChapter}
        onCycleSpeed={voice.cycleSpeed}
        onToggleListening={voice.toggleListening}
      />
    </div>
  )
}

export default App
