import { api } from '@/lib/api';
import type { DashboardStats, ProductivityData } from '@/types';

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const { data } = await api.get<{ stats: DashboardStats }>('/dashboard/stats');
    return data.stats;
  },

  async getProductivity(): Promise<ProductivityData> {
    const { data } = await api.get<{ productivity: ProductivityData }>(
      '/dashboard/productivity',
    );
    return data.productivity;
  },
};

