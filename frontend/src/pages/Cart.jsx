import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import api from "../api/api";

function Cart() {
  const { cart, removeFromCart, clearCart, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customerComment, setCustomerComment] = useState("");

  const handleCheckout = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    if (cart.length === 0) {
      alert("Корзина пуста");
      return;
    }

    if (!deliveryAddress.trim()) {
      alert("Введите адрес доставки");
      return;
    }

    // Проверяем, есть ли restaurant_id у товаров
    const restaurantId = cart[0]?.restaurant_id;
    if (!restaurantId) {
      alert("Ошибка: у товаров нет restaurant_id. Добавьте товары заново.");
      return;
    }

    // Проверяем, что все товары из одного ресторана
    const allSameRestaurant = cart.every(
      (item) => item.restaurant_id === restaurantId
    );
    if (!allSameRestaurant) {
      alert("Ошибка: нельзя заказывать из разных ресторанов одновременно");
      return;
    }

    try {
      // ✅ Все обязательные поля, которые ждёт сервер!
      const orderData = {
        restaurant_id: restaurantId, // ← Обязательно!
        delivery_address: deliveryAddress.trim(), // ← Обязательно!
        payment_method: "cash",
        customer_comment: customerComment.trim(),
        items: cart.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          special_instructions: "",
        })),
      };

      console.log("📦 Отправка заказа:", JSON.stringify(orderData, null, 2));

      const response = await api.post("/orders", orderData);

      if (response.data.success) {
        alert("✅ Заказ успешно оформлен!");
        clearCart();
        navigate("/orders");
      } else {
        alert("❌ " + (response.data.error || "Ошибка оформления заказа"));
      }
    } catch (error) {
      console.error(
        "❌ Ошибка оформления заказа:",
        error.response?.data || error.message
      );
      const errorMsg =
        error.response?.data?.error || "Не удалось оформить заказ";
      alert("❌ " + errorMsg);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="container">
        <h2>🛒 Корзина</h2>
        <p>Корзина пуста</p>
      </div>
    );
  }

  return (
    <div className="container">
      <h2>🛒 Корзина</h2>
      {cart.map((item) => (
        <div key={item.id} className="cart-item">
          <span className="item-name">{item.name}</span>
          <span className="item-quantity">x{item.quantity}</span>
          <span className="item-price">{item.price * item.quantity} ₽</span>

          <button
            className="btn-remove"
            onClick={() => removeFromCart(item.id)}
          >
            Удалить
          </button>
        </div>
      ))}
      <div className="checkout-form">
        <label>
          Адрес доставки
          <input
            type="text"
            value={deliveryAddress}
            onChange={(event) => setDeliveryAddress(event.target.value)}
            placeholder="Улица, дом, квартира"
          />
        </label>

        <label>
          Комментарий к заказу
          <textarea
            value={customerComment}
            onChange={(event) => setCustomerComment(event.target.value)}
            placeholder="Например: код домофона 1234"
          />
        </label>
      </div>
      <div className="cart-total">
        <span>Итого: </span>
        <span>{total} ₽</span>
      </div>
      <div className="cart-actions">
        <button className="btn-checkout" onClick={handleCheckout}>
          Оформить заказ
        </button>
        <button className="btn-clear" onClick={clearCart}>
          Очистить
        </button>
      </div>
    </div>
  );
}

export default Cart;


