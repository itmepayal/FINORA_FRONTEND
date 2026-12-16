import { apiRequest } from "../apiClient";
import type {
  CreateLiabilityPayload,
  DisposeAssetPayload,
  RepayLiabilityPayload,
  SellInvestmentPayload,
  UpdateLiabilityPayload,
  WealthItemPayload,
  WealthLiability,
  WealthRecord,
  WealthSummaryResponse,
} from "./wealth.types";

export async function getWealthSummary(): Promise<WealthSummaryResponse> {
  return apiRequest<WealthSummaryResponse>("/wealth/summary");
}

// Investments
export async function getInvestments(): Promise<{
  investments: WealthRecord[];
  totalPaise: number;
  total: number;
}> {
  return apiRequest("/wealth/investments");
}

export async function createInvestment(
  payload: WealthItemPayload,
): Promise<{ investment: WealthRecord }> {
  return apiRequest("/wealth/investments", {
    method: "POST",
    body: payload,
    headers: payload.idempotencyKey
      ? { "Idempotency-Key": payload.idempotencyKey }
      : undefined,
  });
}

export async function updateInvestment(
  id: string,
  payload: Partial<WealthItemPayload>,
): Promise<{ investment: WealthRecord }> {
  return apiRequest(`/wealth/investments/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function deleteInvestment(
  id: string,
): Promise<{ deletedId: string }> {
  return apiRequest(`/wealth/investments/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function sellInvestment(
  id: string,
  payload: SellInvestmentPayload,
): Promise<{ investment: WealthRecord; transaction?: unknown }> {
  return apiRequest(`/wealth/investments/${encodeURIComponent(id)}/sell`, {
    method: "POST",
    body: payload,
    headers: payload.idempotencyKey
      ? { "Idempotency-Key": payload.idempotencyKey }
      : undefined,
  });
}

// Physical Assets
export async function getWealthAssets(): Promise<{
  assets: WealthRecord[];
  totalPaise: number;
  total: number;
}> {
  return apiRequest("/wealth/assets");
}

export async function createWealthAsset(
  payload: WealthItemPayload,
): Promise<{ asset: WealthRecord }> {
  return apiRequest("/wealth/assets", {
    method: "POST",
    body: payload,
    headers: payload.idempotencyKey
      ? { "Idempotency-Key": payload.idempotencyKey }
      : undefined,
  });
}

export async function updateWealthAsset(
  id: string,
  payload: Partial<WealthItemPayload>,
): Promise<{ asset: WealthRecord }> {
  return apiRequest(`/wealth/assets/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function deleteWealthAsset(
  id: string,
): Promise<{ deletedId: string }> {
  return apiRequest(`/wealth/assets/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function disposeWealthAsset(
  id: string,
  payload: DisposeAssetPayload = {},
): Promise<{ asset: WealthRecord; transaction?: unknown }> {
  return apiRequest(`/wealth/assets/${encodeURIComponent(id)}/dispose`, {
    method: "POST",
    body: payload,
    headers: payload.idempotencyKey
      ? { "Idempotency-Key": payload.idempotencyKey }
      : undefined,
  });
}

// Liabilities
export async function getWealthLiabilities(): Promise<{
  liabilities: WealthLiability[];
  totalPaise: number;
  total: number;
}> {
  return apiRequest("/wealth/liabilities");
}

export async function createWealthLiability(
  payload: CreateLiabilityPayload,
): Promise<{ liability: WealthLiability }> {
  return apiRequest("/wealth/liabilities", {
    method: "POST",
    body: payload,
  });
}

export async function updateWealthLiability(
  id: string,
  payload: UpdateLiabilityPayload,
): Promise<{ liability: WealthLiability }> {
  return apiRequest(`/wealth/liabilities/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function deleteWealthLiability(
  id: string,
): Promise<{ deletedId: string }> {
  return apiRequest(`/wealth/liabilities/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function repayWealthLiability(
  id: string,
  payload: RepayLiabilityPayload,
): Promise<{ liability: WealthLiability; transaction?: unknown }> {
  return apiRequest(`/wealth/liabilities/${encodeURIComponent(id)}/repay`, {
    method: "POST",
    body: payload,
    headers: payload.idempotencyKey
      ? { "Idempotency-Key": payload.idempotencyKey }
      : undefined,
  });
}
