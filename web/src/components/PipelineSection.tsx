import { useState } from 'react'
import { ChevronDown, ChevronRight, Code2, Database, FileSpreadsheet, Layers } from 'lucide-react'
import type { CodeSnippet } from '../types/telemetry'

interface PipelineSectionProps {
  codeSnippets: CodeSnippet[]
  activeVoiceSection: string | null
}

export function PipelineSection({ codeSnippets, activeVoiceSection }: PipelineSectionProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0)

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section
        id="pipeline-python"
        className={`glass-card relative z-10 rounded-3xl p-6 md:p-8 ${
          activeVoiceSection === 'pipeline-python' ? 'voice-section-active' : ''
        }`}
      >
        <div className="mb-4 flex items-center gap-3">
          <div
            style={{ background: 'var(--bg-card-inner)', color: 'var(--accent)' }}
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
          >
            <Code2 className="h-5 w-5" />
          </div>
          <div>
            <span
              style={{ color: 'var(--accent)' }}
              className="font-mono text-xs uppercase tracking-[0.18em]"
            >
              01 // PYTHON TO EXCEL
            </span>
            <h3 className="text-xl font-bold">Automated Data Cleaning &amp; ETL</h3>
          </div>
        </div>

        <p style={{ color: 'var(--text-secondary)' }} className="mb-5 text-sm leading-relaxed">
          Raw e-commerce transactions (113,270 records) were ingested with{' '}
          <code style={{ color: 'var(--accent)' }}>pandas</code> and{' '}
          <code style={{ color: 'var(--accent)' }}>numpy</code>, standardized, audited for shipping
          duration anomalies, enriched into 33 analytical columns, and exported to{' '}
          <code style={{ color: 'var(--secondary)' }}>Ecommerce_Analysis_Ready.xlsx</code>.
        </p>

        <div className="space-y-2.5">
          {codeSnippets.map((snip, idx) => {
            const isOpen = openIdx === idx
            return (
              <div
                key={snip.title}
                style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card-inner)' }}
                className="overflow-hidden rounded-xl border"
              >
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:opacity-90"
                >
                  <div>
                    <div className="text-xs font-semibold">{snip.title}</div>
                    <div style={{ color: 'var(--text-secondary)' }} className="text-[11px]">
                      {snip.summary}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronDown style={{ color: 'var(--accent)' }} className="h-4 w-4 shrink-0" />
                  ) : (
                    <ChevronRight
                      style={{ color: 'var(--text-secondary)' }}
                      className="h-4 w-4 shrink-0"
                    />
                  )}
                </button>
                {isOpen && (
                  <pre
                    style={{ borderColor: 'var(--border-subtle)' }}
                    className="max-h-60 overflow-auto border-t bg-[#05060B] p-3.5 font-mono text-[11px] leading-relaxed text-amber-100"
                  >
                    <code>{snip.code}</code>
                  </pre>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <section
        id="pipeline-excel"
        className={`glass-card relative z-10 rounded-3xl p-6 md:p-8 ${
          activeVoiceSection === 'pipeline-excel' ? 'voice-section-active' : ''
        }`}
      >
        <div className="mb-4 flex items-center gap-3">
          <div
            style={{ background: 'var(--bg-card-inner)', color: 'var(--secondary)' }}
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
          >
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <span
              style={{ color: 'var(--secondary)' }}
              className="font-mono text-xs uppercase tracking-[0.18em]"
            >
              02 // EXCEL TO POWER BI
            </span>
            <h3 className="text-xl font-bold">Pivot Validation &amp; Star Schema</h3>
          </div>
        </div>

        <p style={{ color: 'var(--text-secondary)' }} className="mb-5 text-sm leading-relaxed">
          Cleaned data in Excel verified pivot-table KPIs, regional rollups, and margin tolerances
          before powering a dimensional Star Schema and custom DAX measures inside Power BI.
        </p>

        <div className="space-y-3">
          <div
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card-inner)' }}
            className="rounded-2xl border p-4"
          >
            <div
              style={{ color: 'var(--profit)' }}
              className="mb-1 flex items-center gap-2 text-xs font-semibold"
            >
              <Layers className="h-4 w-4" /> Step 1 — Excel Pivot &amp; Executive Dashboard
            </div>
            <p style={{ color: 'var(--text-secondary)' }} className="text-xs">
              Cross-checked 113,270 rows across Category, Customer Segment, and Region to validate
              $23.16M in total sales and $2.61M in net profit prior to BI modeling.
            </p>
          </div>

          <div
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card-inner)' }}
            className="rounded-2xl border p-4"
          >
            <div
              style={{ color: 'var(--accent)' }}
              className="mb-1 flex items-center gap-2 text-xs font-semibold"
            >
              <Database className="h-4 w-4" /> Step 2 — Star Schema &amp; DAX Measures
            </div>
            <p style={{ color: 'var(--text-secondary)' }} className="text-xs">
              Structured fact orders alongside customer, product, and geolocation dimensions (
              <code>Longitude&amp;Latitude_data.csv</code>) with DAX measures for Profit Margin %,
              YoY Growth, and Loss-Order Ratio.
            </p>
          </div>

          <div
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-card-inner)' }}
            className="rounded-2xl border p-4 font-mono text-[11px]"
          >
            <div style={{ color: 'var(--secondary)' }} className="mb-1">
              // Sample DAX KPI Logic
            </div>
            <div>
              Profit Margin % = DIVIDE(SUM(Orders[profit_per_order]), SUM(Orders[sales_per_order]), 0)
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
