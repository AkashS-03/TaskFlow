import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/lib/api';
import {
  categoryService,
  type CategoryPayload,
} from '@/services/category.service';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => categoryService.getCategories(),
  });
}

export function useCategoryMutations() {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['categories'] });
    void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createCategory = useMutation({
    mutationFn: (payload: CategoryPayload) => categoryService.createCategory(payload),
    onSuccess: (cat) => {
      invalidate();
      toast.success(`Category "${cat.name}" created`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to create category'));
    },
  });

  const updateCategory = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CategoryPayload> }) =>
      categoryService.updateCategory(id, payload),
    onSuccess: (cat) => {
      invalidate();
      toast.success(`Category "${cat.name}" updated`);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to update category'));
    },
  });

  const deleteCategory = useMutation({
    mutationFn: (id: string) => categoryService.deleteCategory(id),
    onSuccess: () => {
      invalidate();
      toast.success('Category deleted');
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, 'Failed to delete category'));
    },
  });

  return {
    createCategory,
    updateCategory,
    deleteCategory,
  };
}

