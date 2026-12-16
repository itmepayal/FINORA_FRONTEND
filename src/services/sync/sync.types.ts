export interface CloudSyncDevice {
  _id?: string;
  userId: string;
  deviceId: string;
  lastSyncedAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CloudSyncCounts {
  accounts: number;
  transactions: number;
  budgets: number;
  goals: number;
  bills: number;
  splits: number;
  investments: number;
  assets: number;
  liabilities: number;
}

export interface SyncStatusResponse {
  currentDevice: CloudSyncDevice | null;
  devices: CloudSyncDevice[];
  counts: CloudSyncCounts;
  serverTime: string;
}

export interface SyncPullSnapshot {
  accounts: unknown[];
  categories: unknown[];
  transactions: unknown[];
  budgets: unknown[];
  goals: unknown[];
  bills: unknown[];
  splits: unknown[];
  investments: unknown[];
  assets: unknown[];
  liabilities: unknown[];
}

export interface SyncPullResponse {
  syncState: CloudSyncDevice;
  since: string | null;
  syncedAt: string;
  data: SyncPullSnapshot;
}

export interface SyncCheckpointResponse {
  syncState: CloudSyncDevice;
}

export interface SyncExportResponse {
  exportedAt: string;
  version: number;
  snapshot: SyncPullSnapshot;
}
