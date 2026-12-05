export interface TelemetryMetadata {
  projectTitle: string
  author: string
  datasetName: string
  rowCount: number
  columnCount: number
  uniqueCustomers: number
  uniqueProducts: number
  uniqueStates: number
  dateRange: {
    start: string
    end: string
  }
  lastSynced: string
}

export interface TelemetryKpis {
  totalSales: number
  totalOrders: number
  totalTransactions: number
  totalProfit: number
  totalQuantity: number
  averageOrderValue: number
  profitMarginPct: number
  lossRatePct: number
  lossOrdersCount: number
}

export interface TimeSeriesPoint {
  period: string
  label: string
  sales: number
  profit: number
  orders: number
  transactions: number
  marginPct: number
}

export interface BreakdownItem {
  name: string
  sales: number
  profit: number
  orders: number
  transactions: number
  quantity: number
  marginPct: number
  lossRatePct: number
}

export interface ProductRankItem {
  name: string
  category: string
  sales: number
  profit: number
  transactions: number
  lossRatePct?: number
}

export interface CubeRow {
  period: string
  category: string
  region: string
  segment: string
  sales: number
  profit: number
  transactions: number
  quantity: number
  losses: number
}

export interface OrderRecord {
  orderId: string
  orderDate: string
  period: string
  customer: string
  segment: string
  region: string
  state: string
  category: string
  product: string
  shippingType: string
  deliveryStatus: string
  quantity: number
  discount: number
  sales: number
  profit: number
}

export interface MarginAlert {
  id: string
  title: string
  metric: string
  detail: string
  fix: string
}

export interface GrowthOpportunity {
  id: string
  title: string
  metric: string
  detail: string
}

export interface AutoInsight {
  id: string
  tag: string
  title: string
  metric: string
  detail: string
  recommendation: string
}

export interface CodeSnippet {
  title: string
  summary: string
  sourceFile: string
  code: string
}

export interface DashboardAsset {
  title: string
  filename: string
  path: string
  source: string
}

export interface TelemetryData {
  metadata: TelemetryMetadata
  kpis: TelemetryKpis
  timeSeries: TimeSeriesPoint[]
  breakdowns: {
    byCategory: BreakdownItem[]
    byRegion: BreakdownItem[]
    bySegment: BreakdownItem[]
    byShippingType: BreakdownItem[]
    byDeliveryStatus: BreakdownItem[]
    topProducts: ProductRankItem[]
    bottomProducts: ProductRankItem[]
  }
  cube: CubeRow[]
  records: OrderRecord[]
  alerts: MarginAlert[]
  opportunities: GrowthOpportunity[]
  autoInsights: AutoInsight[]
  codeSnippets: CodeSnippet[]
  dashboards: DashboardAsset[]
}
