export type SupportedLanguage = "en" | "hi";

export interface BackendUserPreferences {
  _id?: string;
  userId: string;
  notifications: boolean;
  upiTracking: boolean;
  appLock: boolean;
  hideBalance: boolean;
  cloudBackup: boolean;
  currency: string;
  language: SupportedLanguage;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdatePreferencesPayload {
  notifications?: boolean;
  upiTracking?: boolean;
  appLock?: boolean;
  hideBalance?: boolean;
  cloudBackup?: boolean;
  currency?: string;
  language?: SupportedLanguage;
}

export type AuditResourceType =
  | "account"
  | "transfer"
  | "liability"
  | "verification"
  | "budget"
  | "goal"
  | "bill";

export interface AuditLogEntry {
  _id: string;
  userId: string;
  action: string;
  resourceType: AuditResourceType;
  resourceId?: string | null;
  providerRef?: string | null;
  createdAt: string;
}

export interface AuditLogsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ListAuditLogsResponse {
  items: AuditLogEntry[];
  pagination: AuditLogsPagination;
}
