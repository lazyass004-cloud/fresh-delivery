import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import { statusLabels } from "../utils/orderStatus";

function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const handleCancelOrder = async (orderId) => {
    const confirmed = window.confirm(
      "Вы действительно хотите отменить этот заказ?"
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await api.post(`/orders/${orderId}/cancel`, {
        reason: "Отменён пользователем",
      });

      if (response.data.success) {
        setOrders((previousOrders) =>
          previousOrders.map((order) =>
            order.id === orderId ? { ...order, status: "cancelled" } : order
          )
        );
      } else {
        alert(response.data.error || "Не удалось отменить заказ");
      }
    } catch (error) {
      alert(error.response?.data?.error || "Не удалось отменить заказ");
    }
  };

  useEffect(() => {
    async function loadOrders() {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(
          `/orders/user/${user.id}?page=${page}&limit=10`
        );
        if (response.data.success) {
          setOrders(response.data.data);
          setTotalPages(response.data.totalPages);
        } else {
          setError(response.data.error || "Ошибка при загрузке заказов");
        }
      } catch (error) {
        setError(error.response?.data?.error || "Ошибка при загрузке заказов");
      } finally {
        setLoading(false);
      }
    }
    if (user) {
      loadOrders();
    } else {
      setLoading(false);
    }
  }, [user, page]);

  if (loading) {
    return (
      <div className="container">
        <p>Загрузка заказов...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <p>Ошибка: {error}</p>
      </div>
    );
  }

  return (
    <div className="container">
      <h2>Мои заказы</h2>
      {orders.length === 0 ? (
        <p>У вас пока нет заказов</p>
      ) : (
        orders.map((order) => (
          <div key={order.id} className="order-card">
            <h3>Заказ #{order.id.slice(0, 8)}</h3>

            <p>Ресторан: {order.restaurant_name}</p>
            <p>Статус: {statusLabels[order.status] || order.status}</p>

            {order.status === "pending" && (
              <button
                className="btn-cancel-order"
                onClick={() => handleCancelOrder(order.id)}
              >
                Отменить заказ
              </button>
            )}

            <p>Адрес: {order.delivery_address}</p>

            <h4>Содержание заказа</h4>

            <ul>
              {order.items.map((item, index) => (
                <li key={`${order.id}-${index}`}>
                  {item.item_name} — {item.quantity} шт. ×{" "}
                  {Number(item.unit_price)} ₽ = {Number(item.total_price)} ₽
                </li>
              ))}
            </ul>
            <p>Сумма: {Number(order.final_amount)} ₽</p>
            <p>Дата: {new Date(order.created_at).toLocaleString("ru-RU")}</p>
          </div>
        ))
      )}
      {totalPages > 1 && (
        <div>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Назад
          </button>
          <span>
            {" "}
            Страница {page} из {totalPages}{" "}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Вперёд
          </button>
        </div>
      )}
    </div>
  );
}

export default Orders;
