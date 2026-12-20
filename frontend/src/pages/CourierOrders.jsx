import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import { statusLabels } from "../utils/orderStatus";
import "./Orders.css";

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
    <div className="container orders-page">
      <h2 className="page-title">Мои доставки</h2>

      {orders.length === 0 ? (
        <p>Заказов пока нет</p>
      ) : (
        orders.map((order) => {
          return (
            <div key={order.id} className="surface-card order-card">
              <div className="order-card-header">
                <h3>Заказ #{order.id.slice(0, 8)}</h3>
                <p className="order-status" data-status={order.status}>
                  Статус: {statusLabels[order.status] || order.status}
                </p>
              </div>
              <div className="order-details">
                <p>
                  Клиент: {order.client_name}, {order.client_phone}
                </p>
                <p>Адрес доставки: {order.delivery_address}</p>
                <p>Адрес получения: {order.pickup_address}</p>
              </div>
              <div className="order-card-footer">
                <p>
                  Дата: {new Date(order.created_at).toLocaleString("ru-RU")}
                </p>
                {order.status === "picked_up" && (
                  <button
                    className="order-action"
                    onClick={() => {
                      handleStartDelivery(order.id);
                    }}
                  >
                    В пути
                  </button>
                )}
                {order.status === "delivering" && (
                  <button
                    className="order-action"
                    onClick={() => {
                      handleCompleteDelivery(order.id);
                    }}
                  >
                    Доставлен
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

export default CourierOrders;
