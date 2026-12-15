export type Language = 'en' | 'kn' | 'hi';

export type SchemeLevel = 'state' | 'central';

export const SUPPORTED_CRITERION_FIELDS = [
  'state',
  'age',
  'annual_income',
  'gender',
  'occupation',
  'land_acres',
  'is_student',
  'has_disability',
] as const;

export type CriterionField = (typeof SUPPORTED_CRITERION_FIELDS)[number];

export const SUPPORTED_CRITERION_OPERATORS = [
  'eq',
  'ne',
  'in',
  'gt',
  'gte',
  'lt',
  'lte',
] as const;

export type CriterionOperator = (typeof SUPPORTED_CRITERION_OPERATORS)[number];

export type CriterionValue = string | number | boolean | Array<string | number>;

export interface SchemeCriterion {
  criterion_id: string;
  field: CriterionField;
  operator: CriterionOperator;
  value: CriterionValue;
  clause_ref: string;
}

export interface SchemeTranslation {
  name: string;
  summary: string;
  required_documents: string[];
}

export interface Scheme {
  id: string;
  name: string;
  level: SchemeLevel;
  state: string;
  domain: string;
  summary: string;
  official_url: string;
  required_documents: string[];
  criteria: SchemeCriterion[];
  translations: {
    kn?: Partial<SchemeTranslation>;
    hi?: Partial<SchemeTranslation>;
  };
  updated_at?: string;
}

export type GenderOption = '' | 'female' | 'male' | 'other';
export type BooleanSelectOption = '' | 'true' | 'false';

export interface CitizenProfileInput {
  state: string;
  age: string;
  annual_income: string;
  gender: GenderOption;
  occupation: string;
  land_acres: string;
  is_student: BooleanSelectOption;
  has_disability: BooleanSelectOption;
}

export interface NormalizedCitizenProfile {
  state: string | null;
  age: number | null;
  annual_income: number | null;
  gender: 'female' | 'male' | 'other' | null;
  occupation: string | null;
  land_acres: number | null;
  is_student: boolean | null;
  has_disability: boolean | null;
}

export type EligibilityVerdict = 'eligible' | 'needs_more_info' | 'ineligible';

export interface CriterionEvaluation {
  criterion_id: string;
  field: CriterionField;
  operator: CriterionOperator;
  expected: CriterionValue;
  actual: string | number | boolean | null;
  clause_ref: string;
  status: 'passed' | 'failed' | 'missing';
}

export interface EligibilityResult {
  scheme: Scheme;
  verdict: EligibilityVerdict;
  missing_fields: CriterionField[];
  evaluations: CriterionEvaluation[];
  matched_clauses: string[];
  failed_clauses: string[];
}

export interface SchemesApiResponse {
  schemes: Scheme[];
  source: 'supabase' | 'fallback';
  supabaseConfigured: boolean;
  message?: string;
}

export type NotificationChannel = 'email' | 'browser' | 'both';

export interface SavedCitizenProfile {
  id: string;
  profile: CitizenProfileInput;
  email: string;
  notifyEmail: boolean;
  notifyBrowser: boolean;
  language: Language;
  updated_at: string;
}

export interface SchemeNotification {
  id: string;
  profile_id: string;
  scheme_id: string;
  scheme_name: string;
  channel: NotificationChannel;
  status: string;
  created_at: string;
}

export interface RagCitation {
  id: string;
  name: string;
  level: SchemeLevel;
  domain: string;
  official_url: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: RagCitation[];
}

export type AlertLogChannel = 'email';

export interface CitizenPreferencesInput {
  email: string;
  preferred_language: Language;
  domains: string[];
  levels: SchemeLevel[];
  email_enabled: boolean;
}

export interface CitizenPreferenceRecord extends CitizenPreferencesInput {
  user_id: string;
  created_at?: string;
  updated_at: string;
}

export interface SchemeNotificationLogEntry {
  id: string;
  scheme_id: string;
  user_id: string;
  channel: AlertLogChannel;
  recipient: string;
  status: 'sent' | 'logged_provider_unconfigured' | 'failed';
  provider: string;
  status_message: string;
  created_at: string;
}

export interface NotificationDispatchSummary {
  schemeId: string;
  schemeName: string;
  matchedSubscribers: number;
  dispatchedCount: number;
  skippedDuplicates: number;
  emailSent: number;
  providerStatus: {
    emailConfigured: boolean;
  };
  statusMessage: string;
  logs: SchemeNotificationLogEntry[];
}
