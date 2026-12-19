import groceryOrderModel from "../models/groceryOrderModel.js";

async function createGroceryOrder(req, res) {
  const user_id = req.user.userId;
  const orderData = { ...req.body, user_id };

  const order = await groceryOrderModel.createGroceryOrder(orderData);

  return res.status(201).json({
    success: true,
    data: order,
  });
}

export default {
  createGroceryOrder,
};
