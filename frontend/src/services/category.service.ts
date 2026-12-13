import { api } from '@/lib/api';
import type { Category } from '@/types';

export interface CategoryPayload {
  name: string;
  color: string;
}

export const categoryService = {
  async getCategories(): Promise<Category[]> {
    const { data } = await api.get<{ categories: Category[] }>('/categories');
    return data.categories;
  },

  async createCategory(payload: CategoryPayload): Promise<Category> {
    const { data } = await api.post<{ category: Category }>('/categories', payload);
    return data.category;
  },

  async updateCategory(id: string, payload: Partial<CategoryPayload>): Promise<Category> {
    const { data } = await api.put<{ category: Category }>(`/categories/${id}`, payload);
    return data.category;
  },

  async deleteCategory(id: string): Promise<void> {
    await api.delete(`/categories/${id}`);
  },
};

