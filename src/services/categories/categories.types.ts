export type CategoryKind = "expense" | "income" | "transfer" | "all";

export interface BackendCategory {
  _id: string;
  userId?: string | null;
  name: string;
  icon: string;
  kind: CategoryKind;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCategoryPayload {
  name: string;
  icon?: string;
  kind?: CategoryKind;
}

export interface UpdateCategoryPayload {
  name?: string;
  icon?: string;
  kind?: CategoryKind;
}
