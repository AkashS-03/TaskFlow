import { Router } from 'express';
import {
  getCategories,
  postCategory,
  putCategory,
  removeCategory,
} from '../controllers/category.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', getCategories);
router.post('/', validate({ body: createCategorySchema }), postCategory);
router.put(
  '/:id',
  validate({ params: categoryIdParamSchema, body: updateCategorySchema }),
  putCategory,
);
router.delete('/:id', validate({ params: categoryIdParamSchema }), removeCategory);

export default router;

