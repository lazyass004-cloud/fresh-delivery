import productModel from "../models/productModel.js";

async function getProducts(req, res) {
  const products = await productModel.getProducts();

  res.json({
    success: true,
    data: products,
  });
}

export default {
  getProducts,
};
