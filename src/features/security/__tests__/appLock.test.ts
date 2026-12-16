import * as SecureStore from "expo-secure-store";
import {
  disableStoredAppLock,
  isAppLockEnabled,
  isPinConfigured,
  isValidPinFormat,
  saveNewPin,
  setAppLockEnabled,
  verifyStoredPin,
} from "../services/appLock.service";

const mockSecureMem = new Map<string, string>();
const mockSetPreference = jest.fn();

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (k: string) => mockSecureMem.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockSecureMem.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockSecureMem.delete(k);
  }),
}));

jest.mock("expo-crypto", () => {
  const nodeCrypto = require("crypto") as {
    randomBytes: (n: number) => Uint8Array;
    createHash: (alg: string) => { update: (s: string) => { digest: (enc: string) => string } };
  };
  return {
    CryptoDigestAlgorithm: { SHA256: "SHA256" },
    getRandomBytesAsync: jest.fn(async (len: number) => new Uint8Array(nodeCrypto.randomBytes(len))),
    digestStringAsync: jest.fn(async (_alg: string, input: string) =>
      nodeCrypto.createHash("sha256").update(input).digest("hex"),
    ),
  };
});

jest.mock("../../../store/transactions", () => ({
  useTransactions: {
    getState: () => ({
      setPreference: mockSetPreference,
    }),
  },
}));

describe("Finora App Lock Security Service", () => {
  beforeEach(() => {
    mockSecureMem.clear();
    jest.clearAllMocks();
  });

  it("validates 6-digit PIN format", () => {
    expect(isValidPinFormat("123456")).toBe(true);
    expect(isValidPinFormat("12345")).toBe(false);
    expect(isValidPinFormat("12a456")).toBe(false);
  });

  it("hashes PIN with random salt in SecureStore and never stores plaintext", async () => {
    await saveNewPin("482910");
    expect(await isPinConfigured()).toBe(true);
    expect(mockSetPreference).toHaveBeenCalledWith("appLock", true);

    const stored = mockSecureMem.get("finora-lock-pin-v1")!;
    expect(stored).toContain(":");
    expect(stored).not.toContain("482910");

    const okRes = await verifyStoredPin("482910");
    expect(okRes.ok).toBe(true);
  });

  it("enforces cooldown after 3 consecutive incorrect PIN attempts", async () => {
    await saveNewPin("112233");

    const r1 = await verifyStoredPin("000000");
    expect(r1.ok).toBe(false);
    const r2 = await verifyStoredPin("000000");
    expect(r2.ok).toBe(false);
    const r3 = await verifyStoredPin("000000");
    expect(r3.ok).toBe(false);
    if (!r3.ok) {
      expect(r3.retryAfterSeconds).toBeGreaterThanOrEqual(14);
    }

    // Even correct PIN is blocked during cooldown
    const blocked = await verifyStoredPin("112233");
    expect(blocked.ok).toBe(false);
  });

  it("requires valid PIN to disable App Lock and cleans up SecureStore", async () => {
    await saveNewPin("654321");

    const failDisable = await disableStoredAppLock("999999");
    expect(failDisable.ok).toBe(false);
    expect(await isPinConfigured()).toBe(true);

    const okDisable = await disableStoredAppLock("654321");
    expect(okDisable.ok).toBe(true);
    expect(await isPinConfigured()).toBe(false);
    expect(await isAppLockEnabled()).toBe(false);
    expect(mockSetPreference).toHaveBeenCalledWith("appLock", false);
  });

  it("treats App Lock as OFF when preference is missing, invalid, or storage read fails, even if a PIN exists", async () => {
    expect(await isAppLockEnabled()).toBe(false);

    mockSecureMem.set("finora-lock-pin-v1", "salt:hash");
    expect(await isPinConfigured()).toBe(true);
    expect(await isAppLockEnabled()).toBe(false);

    await setAppLockEnabled(true);
    expect(await isAppLockEnabled()).toBe(true);

    await setAppLockEnabled(false);
    expect(await isAppLockEnabled()).toBe(false);

    (SecureStore.getItemAsync as jest.Mock).mockRejectedValueOnce(new Error("storage error"));
    expect(await isAppLockEnabled()).toBe(false);
  });
});
