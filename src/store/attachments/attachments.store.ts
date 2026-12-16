import { create } from "zustand";
import {
  deleteAttachment as deleteAttachmentApi,
  getAttachmentById as getAttachmentByIdApi,
  getAttachments as getAttachmentsApi,
  uploadAttachment as uploadAttachmentApi,
} from "../../services/attachments/attachments.api";
import type {
  AttachmentsPagination,
  BackendAttachment,
  ReceiptUploadAsset,
} from "../../services/attachments/attachments.types";

interface AttachmentStoreState {
  items: BackendAttachment[];
  byTransaction: Record<string, BackendAttachment[]>;
  selectedAttachment: BackendAttachment | null;
  pagination: AttachmentsPagination | null;
  isLoading: boolean;
  isUploading: boolean;
  isDeleting: boolean;
  error: string | null;

  fetchAttachments: (options?: {
    transactionId?: string;
    page?: number;
    limit?: number;
  }) => Promise<BackendAttachment[]>;
  fetchAttachmentById: (id: string) => Promise<BackendAttachment>;
  uploadAttachment: (
    transactionId: string,
    asset: ReceiptUploadAsset,
  ) => Promise<BackendAttachment>;
  deleteAttachment: (id: string, transactionId?: string) => Promise<void>;
  reset: () => void;
}

export const useAttachmentStore = create<AttachmentStoreState>((set, get) => ({
  items: [],
  byTransaction: {},
  selectedAttachment: null,
  pagination: null,
  isLoading: false,
  isUploading: false,
  isDeleting: false,
  error: null,

  fetchAttachments: async (options = {}) => {
    const { transactionId, page = 1, limit = 20 } = options;
    set({ isLoading: true, error: null });

    try {
      const res = await getAttachmentsApi({ transactionId, page, limit });
      const incoming = res.items ?? [];

      set((state) => {
        if (transactionId) {
          return {
            byTransaction: {
              ...state.byTransaction,
              [transactionId]: incoming,
            },
            isLoading: false,
          };
        }

        const merged =
          page > 1
            ? [
                ...state.items,
                ...incoming.filter(
                  (next) => !state.items.some((prev) => prev._id === next._id),
                ),
              ]
            : incoming;

        return {
          items: merged,
          pagination: res.pagination ?? null,
          isLoading: false,
        };
      });

      return incoming;
    } catch (err) {
      set({
        isLoading: false,
        error:
          err instanceof Error ? err.message : "Failed to load attachments",
      });
      return [];
    }
  },

  fetchAttachmentById: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await getAttachmentByIdApi(id);
      set({ selectedAttachment: res.attachment, isLoading: false });
      return res.attachment;
    } catch (err) {
      set({
        isLoading: false,
        error:
          err instanceof Error ? err.message : "Failed to load attachment",
      });
      throw err;
    }
  },

  uploadAttachment: async (transactionId: string, asset: ReceiptUploadAsset) => {
    if (get().isUploading) {
      throw new Error("A receipt upload is already in progress.");
    }
    set({ isUploading: true, error: null });
    try {
      const res = await uploadAttachmentApi({ transactionId, asset });
      const created = res.attachment;
      set((state) => {
        const prevTxList = state.byTransaction[transactionId] ?? [];
        return {
          items: [created, ...state.items.filter((i) => i._id !== created._id)],
          byTransaction: {
            ...state.byTransaction,
            [transactionId]: [
              created,
              ...prevTxList.filter((i) => i._id !== created._id),
            ],
          },
          selectedAttachment: created,
          isUploading: false,
        };
      });
      return created;
    } catch (err) {
      set({
        isUploading: false,
        error:
          err instanceof Error ? err.message : "Failed to upload receipt",
      });
      throw err;
    }
  },

  deleteAttachment: async (id: string, transactionId?: string) => {
    set({ isDeleting: true, error: null });
    try {
      await deleteAttachmentApi(id);
      set((state) => {
        const nextByTx = { ...state.byTransaction };
        if (transactionId && nextByTx[transactionId]) {
          nextByTx[transactionId] = nextByTx[transactionId].filter(
            (a) => a._id !== id,
          );
        } else {
          for (const key of Object.keys(nextByTx)) {
            nextByTx[key] = nextByTx[key].filter((a) => a._id !== id);
          }
        }
        return {
          items: state.items.filter((a) => a._id !== id),
          byTransaction: nextByTx,
          selectedAttachment:
            state.selectedAttachment?._id === id
              ? null
              : state.selectedAttachment,
          isDeleting: false,
        };
      });
    } catch (err) {
      set({
        isDeleting: false,
        error:
          err instanceof Error ? err.message : "Failed to delete attachment",
      });
      throw err;
    }
  },

  reset: () => {
    set({
      items: [],
      byTransaction: {},
      selectedAttachment: null,
      pagination: null,
      isLoading: false,
      isUploading: false,
      isDeleting: false,
      error: null,
    });
  },
}));
