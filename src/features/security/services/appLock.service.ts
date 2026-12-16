import { Platform } from "react-native";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { useTransactions } from "../../../store/transactions";

const SKEY = "finora-lock-pin-v1";
const RKEY = "finora-lock-retry-v1";
const EKEY = "finora-lock-enabled-v1";

type RetryState = { attempts: number; until: number };
type PinListener = (exists: boolean) => void;
type AppLockListener = (enabled: boolean) => void;

const pinListeners = new Set<PinListener>();
const appLockListeners = new Set<AppLockListener>();

export function subscribeAppLockChange(listener: AppLockListener): () => void {
  appLockListeners.add(listener);
  return () => {
    appLockListeners.delete(listener);
  };
}

function notifyAppLockListeners(enabled: boolean): void {
  appLockListeners.forEach((listener) => {
    try {
      listener(enabled);
    } catch {
      // Ignore listener errors
    }
  });
}

export function subscribePinChange(listener: PinListener): () => void {
  pinListeners.add(listener);
  return () => {
    pinListeners.delete(listener);
  };
}

function notifyPinListeners(exists: boolean): void {
  pinListeners.forEach((listener) => {
    try {
      listener(exists);
    } catch {
      // Ignore listener errors
    }
  });
}

async function readSecure(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return globalThis.localStorage?.getItem(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function writeSecure(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function deleteSecure(key: string): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

export async function isPinConfigured(): Promise<boolean> {
  try {
    const stored = await readSecure(SKEY);
    return Boolean(stored && stored.includes(":"));
  } catch {
    return false;
  }
}

export async function isAppLockEnabled(): Promise<boolean> {
  try {
    const raw = await readSecure(EKEY);
    return raw === "true";
  } catch {
    return false;
  }
}

export async function setAppLockEnabled(enabled: boolean): Promise<void> {
  await writeSecure(EKEY, enabled ? "true" : "false");
  useTransactions.getState().setPreference("appLock", enabled);
  notifyAppLockListeners(enabled);
}

export async function saveNewPin(pin: string): Promise<void> {
  if (!isValidPinFormat(pin)) {
    throw new Error("PIN must be exactly 6 digits.");
  }

  const salt = await Crypto.getRandomBytesAsync(16);
  const saltHex = Array.from(salt)
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${saltHex}:${pin}`,
  );

  await writeSecure(SKEY, `${saltHex}:${digest}`);
  await writeSecure(RKEY, JSON.stringify({ attempts: 0, until: 0 }));
  await setAppLockEnabled(true);
  notifyPinListeners(true);
}

export async function verifyStoredPin(
  pin: string,
): Promise<{ ok: true } | { ok: false; message: string; retryAfterSeconds?: number }> {
  if (!isValidPinFormat(pin)) {
    return { ok: false, message: "PIN must be 6 digits." };
  }

  const stored = await readSecure(SKEY);
  if (!stored || !stored.includes(":")) {
    return { ok: false, message: "No lock PIN is configured." };
  }

  let state: RetryState = { attempts: 0, until: 0 };
  try {
    const rawState = await readSecure(RKEY);
    if (rawState) {
      state = JSON.parse(rawState) as RetryState;
    }
  } catch {
    state = { attempts: 0, until: 0 };
  }

  const now = Date.now();
  if (now < state.until) {
    const seconds = Math.ceil((state.until - now) / 1000);
    return {
      ok: false,
      message: `Too many tries. Wait ${seconds} seconds.`,
      retryAfterSeconds: seconds,
    };
  }

  const [salt, digest] = stored.split(":");
  const candidate = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${salt}:${pin}`,
  );

  if (candidate !== digest) {
    const attempts = state.attempts + 1;
    const delay =
      attempts >= 3
        ? Math.min(300000, 15000 * Math.pow(2, Math.min(attempts - 3, 4)))
        : 0;
    await writeSecure(RKEY, JSON.stringify({ attempts, until: now + delay }));
    if (delay > 0) {
      const seconds = Math.ceil(delay / 1000);
      return {
        ok: false,
        message: `Too many tries. Wait ${seconds} seconds.`,
        retryAfterSeconds: seconds,
      };
    }
    return { ok: false, message: "Incorrect PIN. Please try again." };
  }

  await writeSecure(RKEY, JSON.stringify({ attempts: 0, until: 0 }));
  return { ok: true };
}

export async function disableStoredAppLock(pin: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const verified = await verifyStoredPin(pin);
  if (!verified.ok) {
    return { ok: false, message: verified.message };
  }

  await Promise.all([deleteSecure(SKEY), deleteSecure(RKEY)]);
  await setAppLockEnabled(false);
  notifyPinListeners(false);
  return { ok: true };
}
