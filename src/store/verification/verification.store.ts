import { create } from "zustand";
import {
  initiateReversePennyDropApi,
  pollReversePennyDropStatusApi,
  type RpdStatusResponse,
} from "../../services/accounts/verification.api";

interface VerificationStoreState {
  activeAccountId: string | null;
  verificationId: string | null;
  upiLink: string | null;
  status: RpdStatusResponse["status"] | null;
  last4: string | null;
  ifsc: string | null;
  holderNameFromBank: string | null;
  isInitiating: boolean;
  isPolling: boolean;
  error: string | null;

  initiateRpd: (accountId: string) => Promise<void>;
  pollStatus: (verificationId: string) => Promise<RpdStatusResponse | null>;
  reset: () => void;
}

export const useVerificationStore = create<VerificationStoreState>((set) => ({
  activeAccountId: null,
  verificationId: null,
  upiLink: null,
  status: null,
  last4: null,
  ifsc: null,
  holderNameFromBank: null,
  isInitiating: false,
  isPolling: false,
  error: null,

  initiateRpd: async (accountId) => {
    set({
      activeAccountId: accountId,
      verificationId: null,
      upiLink: null,
      status: null,
      last4: null,
      ifsc: null,
      holderNameFromBank: null,
      isInitiating: true,
      error: null,
    });
    try {
      const res = await initiateReversePennyDropApi(accountId);
      set({
        verificationId: res.verificationId,
        upiLink: res.upiLink,
        status: (res.status as RpdStatusResponse["status"]) ?? "CREATED",
      });
    } catch (err) {
      set({
        error:
          err instanceof Error
            ? err.message
            : "Could not start bank verification.",
      });
    } finally {
      set({ isInitiating: false });
    }
  },

  pollStatus: async (verificationId) => {
    set({ isPolling: true, error: null });
    try {
      const res = await pollReversePennyDropStatusApi(verificationId);
      set({
        status: res.status,
        last4: res.last4 ?? null,
        ifsc: res.ifsc ?? null,
        holderNameFromBank: res.holderNameFromBank ?? null,
      });
      return res;
    } catch (err) {
      set({
        error:
          err instanceof Error
            ? err.message
            : "Could not fetch verification status.",
      });
      return null;
    } finally {
      set({ isPolling: false });
    }
  },

  reset: () =>
    set({
      activeAccountId: null,
      verificationId: null,
      upiLink: null,
      status: null,
      last4: null,
      ifsc: null,
      holderNameFromBank: null,
      isInitiating: false,
      isPolling: false,
      error: null,
    }),
}));
