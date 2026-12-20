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

async function getGroceryOrders(req, res) {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 8);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 50
  ) {
    return res.status(400).json({
      success: false,
      error:
        "Параметры page и limit должны быть положительными целыми числами, limit не более 50",
    });
  }
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    return res.status(400).json({
      success: false,
      error: "Слишком большой номер страницы",
    });
  }

  const [orders, total] = await Promise.all([
    groceryOrderModel.getGroceryOrders(limit, offset),
    groceryOrderModel.countGroceryOrders(),
  ]);

  res.json({
    success: true,
    count: orders.length,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    data: orders,
  });
}

export default {
  createGroceryOrder,
  getGroceryOrders,
};
