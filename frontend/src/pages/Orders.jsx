import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import { statusLabels } from "../utils/orderStatus";
import "./Orders.css";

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
        <p className="loading">Загрузка заказов...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <p className="error">Ошибка: {error}</p>
      </div>
    );
  }

  return (
    <div className="container customer-orders">
      <h1 className="page-title">Мои заказы</h1>
      {orders.length === 0 ? (
        <p className="empty">У вас пока нет заказов</p>
      ) : (
        orders.map((order) => (
          <article key={order.id} className="surface-card order-card">
            <header className="order-card-header">
              <div>
                <h2>Заказ #{order.id.slice(0, 8)}</h2>
                <p>{order.restaurant_name}</p>
              </div>
              <p className="order-status" data-status={order.status}>
                {statusLabels[order.status] || order.status}
              </p>
            </header>

            <p>Адрес доставки: {order.delivery_address}</p>

            <div className="order-content">
              <h3>Содержание заказа</h3>
              <ul>
                {order.items.map((item, index) => (
                  <li key={`${order.id}-${index}`}>
                    <span>
                      {item.item_name}
                      <small>{item.quantity} шт. × {Number(item.unit_price)} ₽</small>
                    </span>
                    <strong>{Number(item.total_price)} ₽</strong>
                  </li>
                ))}
              </ul>
            </div>

            <footer className="order-card-footer">
              <div>
                <strong>Итого: {Number(order.final_amount)} ₽</strong>
                <p>
                  <time dateTime={order.created_at}>
                    {new Date(order.created_at).toLocaleString("ru-RU")}
                  </time>
                </p>
              </div>
              {order.status === "pending" && (
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => handleCancelOrder(order.id)}
                >
                  Отменить заказ
                </button>
              )}
            </footer>
          </article>
        ))
      )}
      {totalPages > 1 && (
        <div className="orders-pagination">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Назад
          </button>
          <span>
            Страница {page} из {totalPages}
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
