import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { stockIn,stockOut,listMovements } from "../controllers/stockController";

const router = Router();
router.use(authenticate);
router.get("/movements", listMovements);
router.post("/in", authorize("ADMIN","WAREHOUSE"), stockIn);
router.post("/out", authorize("ADMIN","WAREHOUSE"), stockOut);
export default router;