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

  return (
    <main className="container">
      <h1 className="page-title">Корзина</h1>
      {message && <div className="error">{message}</div>}
      {cart.length === 0 ? (
        <p className="empty">Корзина пуста</p>
      ) : (
        <div className="cart-layout">
          <ul className="surface-card cart-items">
            {cart.map((item) => (
              <li key={item.id} className="cart-item">
                <span className="item-name">
                  {item.name}
                  {item.package_label && ` · ${item.package_label}`}
                </span>
                <span className="item-quantity">
                  <button
                    aria-label={`Уменьшить количество: ${item.name}`}
                    onClick={() => changeQuantity(item.id, -1)}
                  >
                    −
                  </button>
                  <span>×{item.quantity}</span>
                  <button
                    aria-label={`Увеличить количество: ${item.name}`}
                    onClick={() => changeQuantity(item.id, 1)}
                  >
                    +
                  </button>
                </span>
                <span className="item-price">
                  {item.price * item.quantity} ₽
                </span>
                <button
                  className="btn-remove"
                  onClick={() => removeFromCart(item.id)}
                >
                  Удалить
                </button>
              </li>
            ))}
          </ul>

          <section className="surface-card cart-checkout">
            <h2>Доставка</h2>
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
            <p className="cart-total">Итого: {total} ₽</p>
            <div className="cart-actions">
              <button className="btn-checkout" onClick={handleCheckout}>
                Оформить заказ
              </button>
              <button className="btn-danger" onClick={clearCart}>
                Очистить
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default Cart;
