import type { TelemetryData } from '../types/telemetry'

export type VoiceLanguage = 'en' | 'te'

export interface VoiceChapter {
  id: string
  sectionId: string
  shortTitle: string
  sentences: string[]
}

export function formatMoneyForSpeech(amount: number, lang: VoiceLanguage = 'en'): string {
  const abs = Math.abs(amount)
  if (lang === 'te') {
    const prefix = amount < 0 ? 'మైనస్ ' : ''
    if (abs >= 1_000_000) return `${prefix}${(abs / 1_000_000).toFixed(2)} మిలియన్ డాలర్లు`
    if (abs >= 1_000) return `${prefix}${(abs / 1_000).toFixed(1)} వేల డాలర్లు`
    return `${prefix}${abs.toFixed(0)} డాలర్లు`
  }

  const prefix = amount < 0 ? 'negative ' : ''
  if (abs >= 1_000_000) return `${prefix}${(abs / 1_000_000).toFixed(2)} million dollars`
  if (abs >= 1_000) return `${prefix}${(abs / 1_000).toFixed(1)} thousand dollars`
  return `${prefix}${abs.toFixed(0)} dollars`
}

export function formatCountForSpeech(count: number, lang: VoiceLanguage = 'en'): string {
  if (lang === 'te') {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(2)} మిలియన్`
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)} వేలు`
    return String(count)
  }
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(2)} million`
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)} thousand`
  return String(count)
}

export function generateVoiceChapters(
  telemetry: TelemetryData,
  lang: VoiceLanguage = 'en'
): VoiceChapter[] {
  const { kpis, metadata, breakdowns, autoInsights } = telemetry
  const topCategory = breakdowns.byCategory[0]
  const topRegion = [...breakdowns.byRegion].sort((a, b) => b.profit - a.profit)[0]
  const highestLossRegion = [...breakdowns.byRegion].sort(
    (a, b) => b.lossRatePct - a.lossRatePct
  )[0]
  const topThreeInsights = autoInsights.slice(0, 3)

  if (lang === 'te') {
    return [
      {
        id: 'welcome',
        sectionId: 'hero',
        shortTitle: 'కార్యనిర్వాహక స్వాగతం',
        sentences: [
          `నమస్కారం! కిస్తిపాటి శివ ప్రసాద్ రెడ్డి రూపొందించిన శివ అనలిటిక్స్ ఈ-కామర్స్ సేల్స్ ఇన్‌సైట్స్ ఎగ్జిక్యూటివ్ బ్రీఫింగ్‌కు స్వాగతం.`,
          `మొత్తం ఆదాయం ${formatMoneyForSpeech(kpis.totalSales, 'te')} కాగా, నికర లాభం ${formatMoneyForSpeech(kpis.totalProfit, 'te')} (${kpis.profitMarginPct}% మార్జిన్).`,
        ],
      },
      {
        id: 'analytics',
        sectionId: 'analytics',
        shortTitle: 'లైవ్ టెలిమెట్రీ & ట్రెండ్స్',
        sentences: [
          `లైవ్ అనలిటిక్స్ డెక్‌లో కేటగిరీ, ప్రాంతం మరియు సమయం ఆధారంగా ప్రతి చార్ట్‌ను ఫిల్టర్ చేయవచ్చు.`,
          topCategory
            ? `${topCategory.name} ${formatMoneyForSpeech(topCategory.sales, 'te')} తో అగ్రస్థానంలో ఉంది.`
            : '',
          topRegion
            ? `ప్రాంతీయంగా ${topRegion.name} ${formatMoneyForSpeech(topRegion.profit, 'te')} లాభంతో ముందుంది.`
            : '',
        ].filter(Boolean),
      },
      {
        id: 'python',
        sectionId: 'pipeline-python',
        shortTitle: 'పైథాన్ → ఎక్సెల్ పైప్‌లైన్',
        sentences: [
          `పైథాన్ నుండి ఎక్సెల్ ఇంజనీరింగ్ దశలో, పాండాస్ మరియు నంపై ఉపయోగించి ${metadata.rowCount.toLocaleString()} లావాదేవీలను శుభ్రపరిచి ఎక్సెల్‌కు ఎగుమతి చేశాము.`,
        ],
      },
      {
        id: 'excel',
        sectionId: 'pipeline-excel',
        shortTitle: 'ఎక్సెల్ → పవర్ బిఐ మోడల్',
        sentences: [
          `మైక్రోసాఫ్ట్ ఎక్సెల్‌లో పివట్ కేపీఐలను ధృవీకరించి, పవర్ బిఐ స్టార్ స్కీమా మరియు డాక్స్ మోడల్‌ను నిర్మించాము.`,
        ],
      },
      {
        id: 'powerbi',
        sectionId: 'powerbi',
        shortTitle: 'పవర్ బిఐ డ్యాష్‌బోర్డ్',
        sentences: [
          `పవర్ బిఐ ఎగ్జిక్యూటివ్ షోకేస్‌లో హై-రెస్ డ్యాష్‌బోర్డ్ చిత్రాలను పూర్తి స్క్రీన్‌లో చూడవచ్చు.`,
        ],
      },
      {
        id: 'insights',
        sectionId: 'insights',
        shortTitle: 'వ్యూహాత్మక అంశాలు',
        sentences: [
          `మొత్తం ఆర్డర్లలో ${kpis.lossRatePct} శాతం నష్టాన్ని కలిగించేవి ఉన్నాయి${
            highestLossRegion ? `, ముఖ్యంగా ${highestLossRegion.name} ప్రాంతంలో ఎక్కువగా ఉన్నాయి` : ''
          }. శివ అనలిటిక్స్ ఆడియో టూర్ విన్నందుకు ధన్యవాదాలు.`,
        ],
      },
    ]
  }

  return [
    {
      id: 'welcome',
      sectionId: 'hero',
      shortTitle: 'Executive Welcome',
      sentences: [
        `Welcome to SHIVA ANALYTICS, the E-Commerce Sales Insights Executive Briefing by Kistipati Shiva Prasad Reddy.`,
        `Across ${metadata.rowCount.toLocaleString()} transactions, total revenue reached ${formatMoneyForSpeech(kpis.totalSales)}, generating ${formatMoneyForSpeech(kpis.totalProfit)} in net profit at an ${kpis.profitMarginPct} percent margin.`,
      ],
    },
    {
      id: 'analytics',
      sectionId: 'analytics',
      shortTitle: 'Live Telemetry & Trends',
      sentences: [
        `In the Live Analytics Deck, you can cross-filter every chart by category, region, and timeframe.`,
        topCategory
          ? `${topCategory.name} leads revenue at ${formatMoneyForSpeech(topCategory.sales)}, while ${topRegion?.name ?? 'West'} leads profit at ${formatMoneyForSpeech(topRegion?.profit ?? 0)}.`
          : '',
      ].filter(Boolean),
    },
    {
      id: 'python',
      sectionId: 'pipeline-python',
      shortTitle: 'Python → Excel Pipeline',
      sentences: [
        `The Python pipeline ingested raw transactions with pandas and numpy, validated shipping dates, and exported a 33-column dataset to Excel.`,
      ],
    },
    {
      id: 'excel',
      sectionId: 'pipeline-excel',
      shortTitle: 'Excel → Power BI Model',
      sentences: [
        `Excel verified pivot-table KPIs before feeding a Power BI Star Schema with custom DAX measures.`,
      ],
    },
    {
      id: 'powerbi',
      sectionId: 'powerbi',
      shortTitle: 'Power BI Showcase',
      sentences: [
        `Inspect high-resolution Power BI and Excel dashboard captures in the executive lightbox.`,
      ],
    },
    {
      id: 'insights',
      sectionId: 'insights',
      shortTitle: 'Strategic Insights',
      sentences: [
        ...(topThreeInsights.length > 0
          ? topThreeInsights.map(
              (ins, i) => `Insight ${i + 1}: ${ins.title}. ${ins.recommendation}`
            )
          : [`${kpis.lossRatePct} percent of transactions were loss-making.`]),
        `Thank you for listening to the SHIVA ANALYTICS Executive Audio Tour.`,
      ],
    },
  ]
}

export type QuickChipKey =
  | 'Revenue Story'
  | 'Top Performers'
  | 'Margin Health'
  | 'Growth Strategy'

export function generateQuickChipScript(
  chip: QuickChipKey,
  telemetry: TelemetryData,
  lang: VoiceLanguage = 'en'
): string[] {
  const { kpis, breakdowns } = telemetry
  const topCat = breakdowns.byCategory[0]
  const topReg = [...breakdowns.byRegion].sort((a, b) => b.profit - a.profit)[0]
  const worstCat = [...breakdowns.byCategory].sort((a, b) => b.lossRatePct - a.lossRatePct)[0]
  const topProd = breakdowns.topProducts[0]

  if (lang === 'te') {
    switch (chip) {
      case 'Revenue Story':
        return [
          `మొత్తం ${formatCountForSpeech(kpis.totalOrders, 'te')} ఆర్డర్ల ద్వారా ${formatMoneyForSpeech(kpis.totalSales, 'te')} ఆదాయం లభించింది. ${topCat?.name ?? ''} అగ్రస్థానంలో ఉంది.`,
        ]
      case 'Top Performers':
        return [
          `${topReg?.name ?? ''} ప్రాంతం ${formatMoneyForSpeech(topReg?.profit ?? 0, 'te')} లాభంతో ముందుంది. ${topProd?.name ?? ''} అత్యధిక లాభాన్ని అందించింది.`,
        ]
      case 'Margin Health':
        return [
          `నికర లాభ మార్జిన్ ${kpis.profitMarginPct}%. అయితే ${kpis.lossRatePct}% ఆర్డర్లు నష్టాలను నమోదు చేశాయి (${worstCat?.name ?? ''}: ${worstCat?.lossRatePct ?? 0}%).`,
        ]
      case 'Growth Strategy':
        return [
          `డిస్కౌంట్ మార్జిన్ పరిమితిని అమలు చేసి, ${topReg?.name ?? ''} మరియు ${topCat?.name ?? ''} విభాగాలలో వృద్ధిని వేగవంతం చేయండి.`,
        ]
    }
  }

  switch (chip) {
    case 'Revenue Story':
      return [
        `Total revenue is ${formatMoneyForSpeech(kpis.totalSales)} across ${formatCountForSpeech(kpis.totalOrders)} orders, led by ${topCat?.name ?? 'Office Supplies'}.`,
      ]
    case 'Top Performers':
      return [
        `${topReg?.name ?? 'West'} leads regional profit at ${formatMoneyForSpeech(topReg?.profit ?? 0)}, and ${topProd?.name ?? 'Staples'} leads all SKUs.`,
      ]
    case 'Margin Health':
      return [
        `Overall net profit margin is ${kpis.profitMarginPct} percent, while ${kpis.lossRatePct} percent of orders are loss-making.`,
      ]
    case 'Growth Strategy':
      return [
        `Enforce automated discount margin floors and scale inventory in ${topReg?.name ?? 'West'} and ${topCat?.name ?? 'Office Supplies'}.`,
      ]
  }
}

export function generateStandupScript(
  telemetry: TelemetryData,
  lang: VoiceLanguage = 'en'
): string[] {
  const { kpis, breakdowns, autoInsights } = telemetry
  const topCat = breakdowns.byCategory[0]
  const topReg = [...breakdowns.byRegion].sort((a, b) => b.profit - a.profit)[0]
  const worstReg = [...breakdowns.byRegion].sort((a, b) => b.lossRatePct - a.lossRatePct)[0]
  const topAction =
    autoInsights[0]?.recommendation ?? 'Enforce margin-floor guardrails on discounted orders.'

  if (lang === 'te') {
    return [
      `శుభోదయం! మొత్తం ఆదాయం ${formatMoneyForSpeech(kpis.totalSales, 'te')} మరియు నికర లాభం ${formatMoneyForSpeech(kpis.totalProfit, 'te')}. ${topCat?.name ?? ''} మరియు ${topReg?.name ?? ''} అగ్రస్థానంలో ఉన్నాయి, ${worstReg?.name ?? ''} ప్రాంతంలో ${worstReg?.lossRatePct ?? 0}% నష్ట రేటు ఉంది. నేటి ప్రధాన చర్య: డిస్కౌంట్ మార్జిన్ గార్డ్‌రైల్స్ అమలు చేయండి.`,
    ]
  }

  return [
    `Good morning. Portfolio revenue is ${formatMoneyForSpeech(kpis.totalSales)} with ${formatMoneyForSpeech(kpis.totalProfit)} net profit (${kpis.profitMarginPct}% margin). ${topCat?.name ?? ''} leads revenue, ${topReg?.name ?? ''} leads profit, and ${worstReg?.name ?? ''} has the highest loss rate at ${worstReg?.lossRatePct ?? 0}%. Action item: ${topAction}`,
  ]
}
