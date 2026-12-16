import { useCallback, useEffect, useRef, useState } from "react";
import { Linking } from "react-native";
import {
  initiateReversePennyDropApi,
  pollReversePennyDropStatusApi,
  type RpdStatusResponse,
} from "../services/accounts/verification.api";
import { useAccountsStore } from "../store/accounts/accounts.store";

export type RpdUiState = "idle" | "initiating" | "awaiting_upi" | "verified" | "failed" | "expired";

export function useReversePennyDrop() {
  const [state, setState] = useState<RpdUiState>("idle");
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [upiLink, setUpiLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RpdStatusResponse | null>(null);
  const busyRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const checkStatus = useCallback(
    async (targetId?: string) => {
      const id = targetId || verificationId;
      if (!id) return null;
      try {
        const res = await pollReversePennyDropStatusApi(id);
        setResult(res);
        if (res.status === "SUCCESS") {
          stopPolling();
          setState("verified");
          await useAccountsStore.getState().fetchAccounts();
        } else if (res.status === "FAILURE") {
          stopPolling();
          setState("failed");
          setError("Bank verification fail ho gaya. Dobara try karein.");
        } else if (res.status === "EXPIRED") {
          stopPolling();
          setState("expired");
          setError("UPI link expire ho gaya. Naya link generate karein.");
        }
        return res;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Status check nahi ho paya.");
        return null;
      }
    },
    [stopPolling, verificationId],
  );

  const startVerification = useCallback(
    async (accountId: string) => {
      if (busyRef.current) return;
      busyRef.current = true;
      stopPolling();
      setError(null);
      setResult(null);
      setState("initiating");

      try {
        const init = await initiateReversePennyDropApi(accountId);
        setVerificationId(init.verificationId);
        setUpiLink(init.upiLink);
        setState("awaiting_upi");

        const canOpen = await Linking.canOpenURL(init.upiLink).catch(() => false);
        if (canOpen) {
          await Linking.openURL(init.upiLink);
        }

        let ticks = 0;
        pollTimerRef.current = setInterval(() => {
          ticks += 1;
          if (ticks > 40) {
            stopPolling();
            return;
          }
          void checkStatus(init.verificationId);
        }, 3000);
      } catch (err) {
        setState("failed");
        setError(
          err instanceof Error
            ? err.message
            : "Verification shuru nahi ho paya. Kripya dobara try karein.",
        );
      } finally {
        busyRef.current = false;
      }
    },
    [checkStatus, stopPolling],
  );

  const reset = useCallback(() => {
    stopPolling();
    busyRef.current = false;
    setState("idle");
    setVerificationId(null);
    setUpiLink(null);
    setError(null);
    setResult(null);
  }, [stopPolling]);

  return {
    state,
    verificationId,
    upiLink,
    error,
    result,
    startVerification,
    checkStatus,
    reset,
  };
}
