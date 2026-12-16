import { Platform } from "react-native";
import { apiRequest } from "../apiClient";
import type {
  BackendAttachment,
  ListAttachmentsResponse,
  ReceiptUploadAsset,
} from "./attachments.types";

export const MAX_RECEIPT_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
]);

function inferMimeType(asset: ReceiptUploadAsset): string {
  const raw = asset.mimeType?.trim().toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  if (raw && ALLOWED_MIME_TYPES.has(raw)) return raw;

  const target = (asset.name || asset.uri || "").toLowerCase();
  if (target.endsWith(".png")) return "image/png";
  if (target.endsWith(".webp")) return "image/webp";
  if (target.endsWith(".heic")) return "image/heic";
  if (target.endsWith(".jpg") || target.endsWith(".jpeg")) return "image/jpeg";
  return "";
}

export function validateReceiptAsset(asset: ReceiptUploadAsset): {
  mimeType: string;
  fileName: string;
} {
  if (!asset.uri || !asset.uri.trim()) {
    throw new Error("Please select a receipt image.");
  }

  const mimeType = inferMimeType(asset);
  if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error("Unsupported receipt format. Use JPEG, PNG, WebP, or HEIC.");
  }

  if (typeof asset.size === "number" && asset.size > MAX_RECEIPT_FILE_SIZE_BYTES) {
    throw new Error("Receipt image size must not exceed 5 MB.");
  }

  const ext =
    mimeType === "image/png"
      ? "png"
      : mimeType === "image/webp"
        ? "webp"
        : mimeType === "image/heic"
          ? "heic"
          : "jpg";
  const fileName = asset.name?.trim() || `receipt-${Date.now()}.${ext}`;

  return { mimeType, fileName };
}

export async function getAttachments(params?: {
  transactionId?: string;
  page?: number;
  limit?: number;
}): Promise<ListAttachmentsResponse> {
  const search = new URLSearchParams();
  if (params?.transactionId) search.set("transactionId", params.transactionId);
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  const qs = search.toString();
  return apiRequest<ListAttachmentsResponse>(
    `/attachments${qs ? `?${qs}` : ""}`,
  );
}

export async function getAttachmentById(id: string): Promise<{
  attachment: BackendAttachment;
}> {
  return apiRequest(`/attachments/${encodeURIComponent(id)}`);
}

export async function uploadAttachment(params: {
  transactionId: string;
  asset: ReceiptUploadAsset;
}): Promise<{ attachment: BackendAttachment }> {
  const { mimeType, fileName } = validateReceiptAsset(params.asset);
  const formData = new FormData();
  formData.append("transactionId", params.transactionId);

  if (Platform.OS === "web" && params.asset.webFile) {
    formData.append("file", params.asset.webFile);
  } else {
    formData.append("file", {
      uri: params.asset.uri,
      name: fileName,
      type: mimeType,
    } as unknown as Blob);
  }

  return apiRequest<{ attachment: BackendAttachment }>("/attachments", {
    method: "POST",
    body: formData,
  });
}

export async function deleteAttachment(
  id: string,
): Promise<{ deletedId: string }> {
  return apiRequest(`/attachments/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
