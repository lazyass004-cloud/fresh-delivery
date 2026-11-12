import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import { statusLabels } from "../utils/orderStatus";

function CourierOrders() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState([]);

  const handleStartDelivery = async (orderId) => {
    try {
      const response = await api.post(`/orders/${orderId}/start-delivery`);
      if (response.data.success) {
        setOrders((previousOrders) =>
          previousOrders.map((order) =>
            order.id === orderId ? { ...order, status: "delivering" } : order
          )
        );
      } else {
        alert(response.data.error || "Не удалось изменить статус заказа");
      }
    } catch (error) {
      alert(error.response?.data?.error || "Не удалось изменить статус заказа");
    }
  };

  const handleCompleteDelivery = async (orderId) => {
    try {
      const response = await api.post(`/orders/${orderId}/deliver`);
      if (response.data.success) {
        setOrders((previousOrders) =>
          previousOrders.filter((order) => order.id !== orderId)
        );
      } else {
        alert(response.data.error || "Не удалось изменить статус заказа");
      }
    } catch (error) {
      alert(error.response?.data?.error || "Не удалось изменить статус заказа");
    }
  };

  useEffect(() => {
    async function loadOrders() {
      try {
        const response = await api.get(`/orders/courier/${user.id}`);

        if (response.data.success) {
          const list = response.data.data;
          setOrders(list);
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
  }, [user]);

  if (loading)
    return (
      <div className="container">
        <p>Загрузка заказов...</p>
      </div>
    );

  if (error) {
    return (
      <div className="container">
        <p>Ошибка: {error}</p>
      </div>
    );
  }

  return (
    <div className="container">
      <h2>Мои доставки</h2>

      {orders.length === 0 ? (
        <p>Заказов пока нет</p>
      ) : (
        orders.map((order) => {
          return (
            <div key={order.id} className="order-card">
              <h3>Заказ #{order.id.slice(0, 8)}</h3>
              <p>Статус: {statusLabels[order.status] || order.status}</p>
              {order.status === "picked_up" && (
                <button
                  onClick={() => {
                    handleStartDelivery(order.id);
                  }}
                >
                  В пути
                </button>
              )}
              {order.status === "delivering" && (
                <button
                  onClick={() => {
                    handleCompleteDelivery(order.id);
                  }}
                >
                  Доставлен
                </button>
              )}
              <p>
                Клиент: {order.client_name}, {order.client_phone}
              </p>
              <p>Адрес: {order.delivery_address}</p>
              <p>Дата: {new Date(order.created_at).toLocaleString("ru-RU")}</p>
            </div>
          );
        })
      )}
    </div>
  );
}

export default CourierOrders;
