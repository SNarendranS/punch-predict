import { Router } from 'express';
import { predictionController } from '../controllers/predictionController';
import { authenticate } from '../middlewares/auth';

const router = Router();

router.use(authenticate);

router.post('/calculate', predictionController.calculate.bind(predictionController));
router.post('/custom', predictionController.custom.bind(predictionController));

export default router;