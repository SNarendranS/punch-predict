import { Router } from 'express';
import { preferenceController } from '../controllers/preferenceController';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { updatePreferencesSchema } from '../validators/preferenceValidator';

const router = Router();

router.use(authenticate);

router.get('/', preferenceController.get.bind(preferenceController));
router.put('/update', validate(updatePreferencesSchema), preferenceController.update.bind(preferenceController));

export default router;