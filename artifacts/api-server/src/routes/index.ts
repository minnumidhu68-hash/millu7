import { Router, type IRouter } from "express";
import healthRouter from "./health";
import webhookRouter from "./webhook";
import downloadRouter from "./download";

const router: IRouter = Router();

router.use(healthRouter);
router.use(webhookRouter);
router.use(downloadRouter);

export default router;
