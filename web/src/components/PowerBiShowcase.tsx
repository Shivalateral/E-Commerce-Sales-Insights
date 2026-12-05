import { useState } from 'react'
import { Maximize2, Monitor, X } from 'lucide-react'
import type { DashboardAsset } from '../types/telemetry'

interface PowerBiShowcaseProps {
  dashboards: DashboardAsset[]
  isActiveVoiceSection: boolean
}

export function PowerBiShowcase({ dashboards, isActiveVoiceSection }: PowerBiShowcaseProps) {
  const [zoomed, setZoomed] = useState<DashboardAsset | null>(null)

  return (
    <section
      id="powerbi"
      className={`glass-card relative z-10 rounded-3xl p-6 md:p-8 ${
        isActiveVoiceSection ? 'voice-section-active' : ''
      }`}
    >
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span
            style={{ color: 'var(--accent)' }}
            className="font-mono text-xs uppercase tracking-[0.2em]"
          >
            03 // EXECUTIVE BI SHOWCASE
          </span>
          <h2 className="mt-1 text-2xl font-bold md:text-3xl">
            Power BI &amp; Excel Dashboards
          </h2>
        </div>
        <div
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs"
        >
          <Monitor style={{ color: 'var(--accent)' }} className="h-3.5 w-3.5" />
          {dashboards.length} High-Res Captures
        </div>
      </div>

      {dashboards.length === 0 ? (
        <div
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          className="rounded-2xl border border-dashed p-10 text-center text-sm"
        >
          No dashboard screenshots found in <code>web/public/assets/dashboards/</code>.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {dashboards.map((dash) => (
            <div
              key={dash.filename}
              onClick={() => setZoomed(dash)}
              style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card-inner)' }}
              className="group cursor-pointer overflow-hidden rounded-2xl border transition hover:border-[var(--accent)]"
            >
              <div
                style={{ borderColor: 'var(--border-subtle)' }}
                className="flex items-center justify-between border-b px-3.5 py-2"
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-500/80" />
                  <span className="h-2 w-2 rounded-full bg-amber-400/80" />
                  <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                  <span className="ml-2 truncate font-mono text-[11px]">{dash.title}</span>
                </div>
                <Maximize2
                  style={{ color: 'var(--text-secondary)' }}
                  className="h-3.5 w-3.5 transition group-hover:text-[var(--accent)]"
                />
              </div>
              <div className="aspect-video overflow-hidden bg-black">
                <img
                  src={dash.path}
                  alt={dash.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div
                style={{ color: 'var(--text-secondary)' }}
                className="px-3.5 py-2 font-mono text-[10px]"
              >
                Source: {dash.source}
              </div>
            </div>
          ))}
        </div>
      )}

      {zoomed && (
        <div
          onClick={() => setZoomed(null)}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ borderColor: 'var(--accent)', background: 'var(--bg-base)' }}
            className="relative max-h-[90vh] max-w-6xl overflow-hidden rounded-2xl border p-3 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="font-mono text-xs">{zoomed.title}</span>
              <button
                onClick={() => setZoomed(null)}
                style={{ borderColor: 'var(--border-subtle)' }}
                className="rounded-lg border p-1 hover:opacity-80"
                aria-label="Close lightbox"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={zoomed.path}
              alt={zoomed.title}
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  )
}
