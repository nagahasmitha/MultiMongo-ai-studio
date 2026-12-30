export type PageId = 'dashboard' | 'query' | 'explorer' | 'evaluation' | 'about';

export type DatabaseId =
  | 'ecommerce_prod'
  | 'analytics_warehouse'
  | 'support_archive'
  | 'healthcare_records'
  | 'fintech_ledger'
  | 'hr_directory';

export type ModelId =
  | 'mm-pro'
  | 'mm-fast'
  | 'mm-pipeline'
  | 'mm-balanced'
  | 'mm-compact';

export interface ModelInfo {
  id: ModelId;
  name: string;
  provider: string;
  role: string;
  contextWindow: string;
  sampleAccuracy: number;
  syntaxValidity: number;
  avgLatencyMs: number;
  crossDbScore: number;
  deployment: string;
}

export interface SampleDocument {
  _id: string;
  [key: string]: unknown;
}

export interface CollectionInfo {
  name: string;
  description: string;
  documentCount: number;
  avgDocumentSizeBytes: number;
  indexCount: number;
  indexes: string[];
  sampleDocuments: SampleDocument[];
}

export interface DatabaseInfo {
  id: DatabaseId;
  name: string;
  environment: string;
  region: string;
  description: string;
  storageSizeMb: number;
  collections: CollectionInfo[];
}

export interface SampleQueryPreset {
  id: string;
  title: string;
  prompt: string;
  database: DatabaseId | 'all';
  collection: string;
  keywords: string[];
  pipeline: string;
  explanation: string;
  estimatedRows: number;
  sampleLatencyMs: number;
  results: Record<string, unknown>[];
}

export type LanguageCode = 'auto' | 'ta-IN' | 'hi-IN' | 'te-IN' | 'ml-IN' | 'en-IN';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  ttsLanguage: string;
}

export interface RecentQueryLog {
  id: string;
  prompt: string;
  detectedLanguage?: string;
  englishTranslation?: string;
  plainSummary?: string;
  nativeSummary?: string;
  mongoCode?: string;
  results?: Record<string, unknown>[];
  database: DatabaseId;
  collection: string;
  model?: string;
  timestamp: string;
  latencyMs: number;
  matchedRows: number;
  status: 'Succeeded' | 'Needs Review';
}

export interface DashboardTrendPoint {
  label: string;
  queries: number;
  accuracy: number;
}

export type EvalStrategy = 'Baseline Prompt' | 'Schema-Aware' | 'Multi-DB Router';
export type EvalStatus = 'Passed' | 'Needs Review' | 'Failed';
export type EvalComplexity = 'Simple Find' | 'Filter & Sort' | 'Aggregation' | 'Cross-DB Join';

export interface EvaluationCase {
  id: string;
  prompt: string;
  targetDatabase: DatabaseId;
  complexity: EvalComplexity;
  strategy: EvalStrategy;
  status: EvalStatus;
  syntaxValid: boolean;
  latencyMs: number;
  expectedQuery: string;
  generatedQuery: string;
  reviewerNote: string;
}

export interface SchemaFieldSummary {
  field: string;
  types: string[];
  presencePercent: number;
  sampleValue: string;
}
