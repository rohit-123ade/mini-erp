import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth";
import { listProducts,getProduct,createProduct,updateProduct } from "../controllers/productController";

const router = Router();
router.use(authenticate);
router.get("/", listProducts);
router.get("/:id", getProduct);
router.post("/", authorize("ADMIN","WAREHOUSE"), createProduct);
router.put("/:id", authorize("ADMIN","WAREHOUSE"), updateProduct);
export default router;