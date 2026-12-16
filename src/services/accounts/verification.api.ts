import { apiRequest } from "../apiClient";
import type { BackendAccount } from "./accounts.types";

export interface RpdInitiateResponse {
  verificationId: string;
  refId: string;
  upiLink: string;
  qrCode?: string;
  validUpto?: string;
  status: string;
}

export interface RpdStatusResponse {
  verificationId: string;
  refId: string;
  status: "CREATED" | "PENDING" | "SUCCESS" | "EXPIRED" | "FAILURE";
  last4?: string | null;
  ifsc?: string | null;
  holderNameFromBank?: string | null;
  account?: BackendAccount | null;
}

export async function initiateReversePennyDropApi(
  accountId: string,
): Promise<RpdInitiateResponse> {
  return apiRequest<RpdInitiateResponse>("/verify/reverse-penny-drop", {
    method: "POST",
    body: { accountId },
  });
}

export async function pollReversePennyDropStatusApi(
  verificationId: string,
): Promise<RpdStatusResponse> {
  return apiRequest<RpdStatusResponse>(
    `/verify/reverse-penny-drop/${encodeURIComponent(verificationId)}/status`,
    { method: "GET" },
  );
}
