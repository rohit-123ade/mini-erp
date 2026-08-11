import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { listCustomers,getCustomer,createCustomer,updateCustomer,deleteCustomer,addFollowUp } from "../controllers/customerController";

const router = Router();
router.use(authenticate);
router.get("/", listCustomers);
router.get("/:id", getCustomer);
router.post("/", authorize("ADMIN","SALES"), createCustomer);
router.put("/:id", authorize("ADMIN","SALES"), updateCustomer);
router.delete("/:id", authorize("ADMIN"), deleteCustomer);
router.post("/:id/follow-ups", authorize("ADMIN","SALES"), addFollowUp);
export default router;