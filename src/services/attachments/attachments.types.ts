export interface BackendAttachment {
  _id: string;
  transactionId: string;
  userId: string;
  storageUri: string;
  mimeType: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AttachmentsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ListAttachmentsResponse {
  items: BackendAttachment[];
  pagination: AttachmentsPagination;
}

export interface ReceiptUploadAsset {
  uri: string;
  name?: string | null;
  mimeType?: string | null;
  size?: number | null;
  webFile?: File | null;
}
