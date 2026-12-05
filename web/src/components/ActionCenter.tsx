import { useState } from 'react'
import { AlertTriangle, Play, Sliders, TrendingUp, Volume2 } from 'lucide-react'
import type { TelemetryData } from '../types/telemetry'
import { SpotlightCard } from './SpotlightCard'
import {
  formatMoneyForSpeech,
  generateStandupScript,
  type VoiceLanguage,
} from '../utils/voiceScripts'

interface ActionCenterProps {
  telemetry: TelemetryData
  language: VoiceLanguage
  onSpeak: (sentences: string[], title: string, sectionId?: string, slot?: string) => void
}

export function ActionCenter({ telemetry, language, onSpeak }: ActionCenterProps) {
  const [aovDeltaPct, setAovDeltaPct] = useState(5)
  const [volumeDeltaPct, setVolumeDeltaPct] = useState(10)

  const baseSales = telemetry.kpis.totalSales
  const baseProfit = telemetry.kpis.totalProfit
  const marginRatio = baseSales > 0 ? baseProfit / baseSales : 0.11
  const projectedRevenue = baseSales * (1 + aovDeltaPct / 100) * (1 + volumeDeltaPct / 100)
  const aovProfitLift = baseSales * (aovDeltaPct / 100) * (1 + volumeDeltaPct / 100) * 0.65
  const projectedProfit = baseProfit * (1 + volumeDeltaPct / 100) + aovProfitLift
  const projectedMarginPct =
    projectedRevenue > 0 ? (projectedProfit / projectedRevenue) * 100 : marginRatio * 100

  return (
    <section
      id="action-center"
      className="glass-card relative z-10 rounded-3xl p-6 md:p-8"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span
            style={{ color: 'var(--accent)' }}
            className="font-mono text-xs uppercase tracking-[0.2em]"
          >
            03.5 // EXECUTIVE COMMAND
          </span>
          <h2 className="mt-1 text-2xl font-bold md:text-3xl">
            Sales Manager Action Center
          </h2>
        </div>

        <button
          onClick={() =>
            onSpeak(
              generateStandupScript(telemetry, language),
              language === 'te' ? 'మార్నింగ్ సేల్స్ స్టాండప్ (60s)' : 'Morning Sales Standup (60s)',
              'action-center',
              'standup'
            )
          }
          style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
          className="no-print inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-lg transition hover:brightness-110"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Morning Sales Standup (60s)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Margin Leak & Risk Alerts */}
        <div className="space-y-3">
          <div
            className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider"
            style={{ color: 'var(--loss)' }}
          >
            <AlertTriangle className="h-4 w-4" /> Margin Leak &amp; Risk Alerts
          </div>
          {telemetry.alerts.map((al) => (
            <SpotlightCard key={al.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">{al.title}</h3>
                    <span
                      style={{ color: 'var(--loss)' }}
                      className="rounded-md border border-current/30 px-2 py-0.5 font-mono text-[10px] font-bold"
                    >
                      {al.metric}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs">
                    {al.detail}
                  </p>
                  <p style={{ color: 'var(--profit)' }} className="mt-1.5 text-[11px] font-medium">
                    Fix: {al.fix}
                  </p>
                </div>
                <button
                  onClick={() =>
                    onSpeak(
                      [`Risk Alert: ${al.title}. ${al.detail} Recommended fix: ${al.fix}`],
                      al.title
                    )
                  }
                  style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
                  className="no-print shrink-0 rounded-lg border p-1.5 transition hover:opacity-80"
                  title="Explain this alert"
                  aria-label={`Explain ${al.title}`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </SpotlightCard>
          ))}
        </div>

        {/* Growth Opportunity Cards */}
        <div className="space-y-3">
          <div
            className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider"
            style={{ color: 'var(--profit)' }}
          >
            <TrendingUp className="h-4 w-4" /> Growth Opportunity Cards
          </div>
          {telemetry.opportunities.map((opp) => (
            <SpotlightCard key={opp.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold">{opp.title}</h3>
                    <span
                      style={{ color: 'var(--profit)' }}
                      className="rounded-md border border-current/30 px-2 py-0.5 font-mono text-[10px] font-bold"
                    >
                      {opp.metric}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }} className="mt-1 text-xs">
                    {opp.detail}
                  </p>
                </div>
                <button
                  onClick={() =>
                    onSpeak([`Growth Opportunity: ${opp.title}. ${opp.detail}`], opp.title)
                  }
                  style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
                  className="no-print shrink-0 rounded-lg border p-1.5 transition hover:opacity-80"
                  title="Explain this opportunity"
                  aria-label={`Explain ${opp.title}`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>

      {/* Interactive What-If Sales Simulator */}
      <SpotlightCard className="mt-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders style={{ color: 'var(--accent)' }} className="h-4 w-4" />
            <h3 className="text-sm font-bold">Interactive What-If Sales Simulator</h3>
          </div>
          <button
            onClick={() =>
              onSpeak(
                [
                  `With an AOV change of ${aovDeltaPct} percent and order volume growth of ${volumeDeltaPct} percent, projected revenue reaches ${formatMoneyForSpeech(
                    projectedRevenue,
                    language
                  )} and projected net profit is ${formatMoneyForSpeech(projectedProfit, language)}.`,
                ],
                'What-If Simulation'
              )
            }
            style={{ color: 'var(--accent)', borderColor: 'var(--border-subtle)' }}
            className="no-print inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px]"
          >
            <Volume2 className="h-3.5 w-3.5" /> Explain Forecast
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="mb-1 flex justify-between font-mono text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>AOV / Price Change %</span>
              <span style={{ color: 'var(--accent)' }} className="font-bold">
                {aovDeltaPct >= 0 ? `+${aovDeltaPct}%` : `${aovDeltaPct}%`}
              </span>
            </div>
            <input
              type="range"
              min={-20}
              max={30}
              step={1}
              value={aovDeltaPct}
              onChange={(e) => setAovDeltaPct(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Order Volume Growth %</span>
              <span style={{ color: 'var(--profit)' }} className="font-bold">
                {volumeDeltaPct >= 0 ? `+${volumeDeltaPct}%` : `${volumeDeltaPct}%`}
              </span>
            </div>
            <input
              type="range"
              min={-20}
              max={40}
              step={1}
              value={volumeDeltaPct}
              onChange={(e) => setVolumeDeltaPct(Number(e.target.value))}
              className="w-full accent-[var(--profit)]"
            />
          </div>

          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div style={{ color: 'var(--text-secondary)' }} className="font-mono text-[10px] uppercase">
              Projected Revenue
            </div>
            <div
              style={{ color: 'var(--accent)' }}
              className="mt-1 font-mono text-lg font-bold tabular-nums"
            >
              ${(projectedRevenue / 1_000_000).toFixed(2)}M
            </div>
          </div>

          <div
            className="rounded-xl border p-3"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div style={{ color: 'var(--text-secondary)' }} className="font-mono text-[10px] uppercase">
              Projected Profit ({projectedMarginPct.toFixed(1)}%)
            </div>
            <div
              style={{ color: 'var(--profit)' }}
              className="mt-1 font-mono text-lg font-bold tabular-nums"
            >
              ${(projectedProfit / 1_000_000).toFixed(2)}M
            </div>
          </div>
        </div>
      </SpotlightCard>
    </section>
  )
}
