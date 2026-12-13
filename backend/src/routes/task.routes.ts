import { Router } from 'express';
import {
  getTask,
  getTasks,
  patchTaskStatus,
  postTask,
  putTask,
  removeTask,
} from '../controllers/task.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from '../validators/task.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate({ query: listTasksQuerySchema }), getTasks);
router.get('/:id', validate({ params: taskIdParamSchema }), getTask);
router.post('/', validate({ body: createTaskSchema }), postTask);
router.put(
  '/:id',
  validate({ params: taskIdParamSchema, body: updateTaskSchema }),
  putTask,
);
router.patch(
  '/:id/status',
  validate({ params: taskIdParamSchema, body: updateTaskStatusSchema }),
  patchTaskStatus,
);
router.delete('/:id', validate({ params: taskIdParamSchema }), removeTask);

export default router;

