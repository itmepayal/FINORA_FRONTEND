import { apiRequest } from "../apiClient";
import type {
  BackendCategory,
  CategoryKind,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from "./categories.types";

export async function getCategoriesApi(kind?: CategoryKind): Promise<BackendCategory[]> {
  const qs = kind ? `?kind=${encodeURIComponent(kind)}` : "";
  const data = await apiRequest<{ categories: BackendCategory[] }>(`/categories${qs}`, {
    method: "GET",
  });
  return data.categories ?? [];
}

export async function createCategoryApi(
  payload: CreateCategoryPayload,
): Promise<BackendCategory> {
  const data = await apiRequest<{ category: BackendCategory }>("/categories", {
    method: "POST",
    body: payload,
  });
  return data.category;
}

export async function updateCategoryApi(
  id: string,
  payload: UpdateCategoryPayload,
): Promise<BackendCategory> {
  const data = await apiRequest<{ category: BackendCategory }>(
    `/categories/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return data.category;
}

export async function deleteCategoryApi(id: string): Promise<void> {
  await apiRequest<null>(`/categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
