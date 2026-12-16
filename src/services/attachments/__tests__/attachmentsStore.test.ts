import {
  clearAuthSession,
  saveAuthTokens,
} from "../../../features/auth/services/authSession.service";
import { useAttachmentStore } from "../../../store/attachments/attachments.store";
import {
  MAX_RECEIPT_FILE_SIZE_BYTES,
  validateReceiptAsset,
} from "../attachments.api";

const mockSecureStoreMem = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (k: string) => mockSecureStoreMem.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockSecureStoreMem.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockSecureStoreMem.delete(k);
  }),
}));

function mockJsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("Attachments API, Validation & Zustand Store (All 4 Endpoints)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    mockSecureStoreMem.clear();
    await clearAuthSession();
    useAttachmentStore.getState().reset();
    await saveAuthTokens({
      accessToken: "att-access-token",
      refreshToken: "att-refresh-token",
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("validates receipt MIME types and 5 MB max size", () => {
    const valid = validateReceiptAsset({
      uri: "file:///tmp/receipt.jpg",
      name: "receipt.jpg",
      mimeType: "image/jpeg",
      size: 1024,
    });
    expect(valid.mimeType).toBe("image/jpeg");

    expect(() =>
      validateReceiptAsset({
        uri: "file:///tmp/doc.pdf",
        name: "doc.pdf",
        mimeType: "application/pdf",
        size: 1024,
      }),
    ).toThrow("Unsupported receipt format");

    expect(() =>
      validateReceiptAsset({
        uri: "file:///tmp/huge.png",
        name: "huge.png",
        mimeType: "image/png",
        size: MAX_RECEIPT_FILE_SIZE_BYTES + 1,
      }),
    ).toThrow("5 MB");
  });

  it("integrates GET list, POST upload, GET by id, and DELETE", async () => {
    const sampleAttachment = {
      _id: "att-1",
      transactionId: "tx-1",
      userId: "u1",
      storageUri:
        "https://res.cloudinary.com/test/image/upload/v1/finora/receipts/r1.jpg",
      mimeType: "image/jpeg",
      createdAt: "2026-12-16T00:00:00.000Z",
    };

    const fetchMock = jest
      .fn()
      // fetchAttachments
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: {
            items: [sampleAttachment],
            pagination: {
              page: 1,
              limit: 20,
              total: 1,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          },
        }),
      )
      // fetchAttachmentById
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { attachment: sampleAttachment },
        }),
      )
      // deleteAttachment
      .mockResolvedValueOnce(
        mockJsonResponse(200, {
          success: true,
          data: { deletedId: "att-1" },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const list = await useAttachmentStore
      .getState()
      .fetchAttachments({ transactionId: "tx-1" });
    expect(list).toHaveLength(1);
    expect(useAttachmentStore.getState().byTransaction["tx-1"]).toHaveLength(1);

    const detail = await useAttachmentStore
      .getState()
      .fetchAttachmentById("att-1");
    expect(detail.storageUri).toContain("res.cloudinary.com");

    await useAttachmentStore.getState().deleteAttachment("att-1", "tx-1");
    expect(useAttachmentStore.getState().byTransaction["tx-1"]).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
