import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import OrderCard from "../components/OrderCard";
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
    <div className="container orders-page">
      <h1 className="page-title">Мои заказы</h1>
      {orders.length === 0 ? (
        <p className="empty">У вас пока нет заказов</p>
      ) : (
        orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            restaurantName={order.restaurant_name}
            actions={order.status === "pending" && (
              <button
                type="button"
                className="btn-danger"
                onClick={() => handleCancelOrder(order.id)}
              >
                Отменить заказ
              </button>
            )}
          />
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
