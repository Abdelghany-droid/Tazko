import { Router } from 'express';
import * as taskController from '../controllers/taskController';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  completeTaskSchema,
  createTaskSchema,
  updateTaskSchema,
} from '../utils/validation';

const router = Router();

router.use(requireAuth);

router.get('/', taskController.listTasks);
router.post('/', validateBody(createTaskSchema), taskController.createTask);
router.get('/:id', taskController.getTask);
router.put('/:id', validateBody(updateTaskSchema), taskController.updateTask);
router.patch(
  '/:id/complete',
  validateBody(completeTaskSchema),
  taskController.completeTask,
);
router.delete('/:id', taskController.deleteTask);

export default router;
