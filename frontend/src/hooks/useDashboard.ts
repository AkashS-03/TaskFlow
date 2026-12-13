import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '@/services/dashboard.service';

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: () => dashboardService.getStats(),
  });
}

export function useDashboardProductivity() {
  return useQuery({
    queryKey: ['dashboard', 'productivity'],
    queryFn: () => dashboardService.getProductivity(),
  });
}

