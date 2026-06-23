import { Router } from 'express';
import { breakTemplateController } from '../controllers/breakTemplateController';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { createBreakTemplateSchema, updateBreakTemplateSchema } from '../validators/breakTemplateValidator';

const router = Router();

router.use(authenticate);

router.get('/', breakTemplateController.getAll.bind(breakTemplateController));
router.post('/create', validate(createBreakTemplateSchema), breakTemplateController.create.bind(breakTemplateController));
router.put('/update/:id', validate(updateBreakTemplateSchema), breakTemplateController.update.bind(breakTemplateController));
router.delete('/delete/:id', breakTemplateController.delete.bind(breakTemplateController));

export default router;