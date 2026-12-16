import { create } from "zustand";
import {
  createCategoryApi,
  deleteCategoryApi,
  getCategoriesApi,
  updateCategoryApi,
} from "../../services/categories/categories.api";
import type {
  BackendCategory,
  CategoryKind,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from "../../services/categories/categories.types";

interface CategoriesStoreState {
  categories: BackendCategory[];
  systemCategories: BackendCategory[];
  customCategories: BackendCategory[];
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  error: string | null;

  clearError: () => void;
  fetchCategories: (kind?: CategoryKind) => Promise<BackendCategory[]>;
  createCategory: (payload: CreateCategoryPayload) => Promise<BackendCategory>;
  updateCategory: (id: string, payload: UpdateCategoryPayload) => Promise<BackendCategory>;
  deleteCategory: (id: string) => Promise<void>;
  resetStore: () => void;
}

function splitCategories(list: BackendCategory[]) {
  const systemCategories = list.filter((c) => !c.userId);
  const customCategories = list.filter((c) => Boolean(c.userId));
  return { systemCategories, customCategories };
}

export const useCategoriesStore = create<CategoriesStoreState>((set, get) => ({
  categories: [],
  systemCategories: [],
  customCategories: [],
  isLoading: false,
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchCategories: async (kind) => {
    set({ isLoading: true, error: null });
    try {
      const categories = await getCategoriesApi(kind);
      set({ categories, ...splitCategories(categories) });
      return categories;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not load categories.";
      set({ error: message });
      return get().categories;
    } finally {
      set({ isLoading: false });
    }
  },

  createCategory: async (payload) => {
    set({ isCreating: true, error: null });
    try {
      const created = await createCategoryApi(payload);
      await get().fetchCategories();
      return created;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create category.";
      set({ error: message });
      throw err;
    } finally {
      set({ isCreating: false });
    }
  },

  updateCategory: async (id, payload) => {
    set({ isUpdating: true, error: null });
    try {
      const updated = await updateCategoryApi(id, payload);
      await get().fetchCategories();
      return updated;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not update category.";
      set({ error: message });
      throw err;
    } finally {
      set({ isUpdating: false });
    }
  },

  deleteCategory: async (id) => {
    set({ isDeleting: true, error: null });
    try {
      await deleteCategoryApi(id);
      set((state) => {
        const categories = state.categories.filter((c) => c._id !== id);
        return { categories, ...splitCategories(categories) };
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not delete category.";
      set({ error: message });
      throw err;
    } finally {
      set({ isDeleting: false });
    }
  },

  resetStore: () =>
    set({
      categories: [],
      systemCategories: [],
      customCategories: [],
      isLoading: false,
      isCreating: false,
      isUpdating: false,
      isDeleting: false,
      error: null,
    }),
}));
