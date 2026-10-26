import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import api from "../api/api";

function Cart() {
  const { cart, removeFromCart, clearCart, total, changeQuantity } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customerComment, setCustomerComment] = useState("");
  const [message, setMessage] = useState("");

  const handleCheckout = async () => {
    setMessage("");
    if (!user) {
      navigate("/login");
      return;
    }

    if (cart.length === 0) {
      setMessage("Корзина пуста");
      return;
    }

    if (!deliveryAddress.trim()) {
      setMessage("Введите адрес доставки");
      return;
    }

    // Проверяем, есть ли restaurant_id у товаров
    const restaurantId = cart[0]?.restaurant_id;
    if (!restaurantId) {
      setMessage(
        "Ошибка: у товаров нет restaurant_id. Добавьте товары заново."
      );
      return;
    }

    // Проверяем, что все товары из одного ресторана
    const allSameRestaurant = cart.every(
      (item) => item.restaurant_id === restaurantId
    );
    if (!allSameRestaurant) {
      setMessage("Ошибка: нельзя заказывать из разных ресторанов одновременно");
      return;
    }

    try {
      // ✅ Все обязательные поля, которые ждёт сервер!
      const orderData = {
        restaurant_id: restaurantId,
        delivery_address: deliveryAddress.trim(),
        payment_method: "cash",
        customer_comment: customerComment.trim(),
        items: cart.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
          special_instructions: "",
        })),
      };

      const response = await api.post("/orders", orderData);

      if (response.data.success) {
        clearCart();
        navigate("/orders");
      } else {
        setMessage(response.data.error || "Ошибка оформления заказа");
      }
    } catch (error) {
      console.error(
        "Ошибка оформления заказа:",
        error.response?.data || error.message
      );
      const errorMsg =
        error.response?.data?.error || "Не удалось оформить заказ";
      setMessage(errorMsg);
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
      {message && <div className="error">{message}</div>}
      {cart.map((item) => (
        <div key={item.id} className="cart-item">
          <span className="item-name">{item.name}</span>
          <span className="item-quantity">
            <button onClick={() => changeQuantity(item.id, -1)}>−</button> x
            {item.quantity}{" "}
            <button onClick={() => changeQuantity(item.id, 1)}>+</button>
          </span>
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
