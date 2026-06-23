import { Router } from 'express';
import { dailyLogController } from '../controllers/dailyLogController';
import { authenticate } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { saveLogSchema, appendTimestampSchema } from '../validators/dailyLogValidator';

const router = Router();

router.use(authenticate);

router.get('/today', dailyLogController.getToday.bind(dailyLogController));
router.post('/save', validate(saveLogSchema), dailyLogController.save.bind(dailyLogController));
router.post('/append', validate(appendTimestampSchema), dailyLogController.append.bind(dailyLogController));
router.post('/reset', dailyLogController.reset.bind(dailyLogController));

export default router;