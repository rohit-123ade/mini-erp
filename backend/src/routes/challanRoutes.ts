import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { listChallans,getChallan,createChallan,confirmChallan } from "../controllers/challanController";

const router = Router();
router.use(authenticate);
router.get("/", listChallans);
router.get("/:id", getChallan);
router.post("/", authorize("ADMIN","SALES"), createChallan);
router.post("/:id/confirm", authorize("ADMIN","SALES"), confirmChallan);
export default router;