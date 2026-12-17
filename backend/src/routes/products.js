import express from "express";
import productController from "../controllers/productController.js";

const router = express.Router();

//GET

router.get("/", productController.getProducts);

export default router;