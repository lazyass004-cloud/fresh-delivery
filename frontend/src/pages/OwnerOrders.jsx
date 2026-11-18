import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import { statusLabels, ownerActions } from "../utils/orderStatus";

function OwnerOrders() {
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const handleChangeStatus = async (orderId, nextStatus) => {
    try {
      const response = await api.patch(`/orders/${orderId}/status`, {
        status: nextStatus,
      });
      if (response.data.success) {
        setOrders((previousOrders) =>
          previousOrders.map((order) =>
            order.id === orderId ? { ...order, status: nextStatus } : order
          )
        );
      } else {
        alert(response.data.error || "Не удалось изменить статус заказа");
      }
    } catch (error) {
      alert(error.response?.data?.error || "Не удалось изменить статус заказа");
    }
  };

  const handleAssignCourier = async (orderId) => {
    try {
      const response = await api.post(`/orders/${orderId}/assign`);
      if (response.data.success) {
        const { order, courier } = response.data.data;
        setOrders((previousOrders) =>
          previousOrders.map((item) =>
            item.id === orderId ? { ...item, status: order.status } : item
          )
        );
        alert(`Назначен курьер: ${courier.full_name}`);
      } else {
        alert(response.data.error || "Не удалось назначить курьера");
      }
    } catch (error) {
      alert(error.response?.data?.error || "Не удалось назначить курьера");
    }
  };

  useEffect(() => {
    async function loadOrders() {
      try {
        const response = await api.get(`/restaurants/mine`);

        if (response.data.success) {
          const list = response.data.data;
          setRestaurants(list);
          setSelectedId(list[0]?.id);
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

  useEffect(() => {
    async function loadRestaurantOrders() {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(
          `/orders/restaurant/${selectedId}?page=${page}&limit=10`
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

    if (selectedId) {
      loadRestaurantOrders();
    } else {
      setLoading(false);
    }
  }, [selectedId, page]);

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

  if (restaurants.length === 0) {
    return (
      <div className="container">
        <p>У вас еще нет ресторанов</p>
      </div>
    );
  }
  return (
    <div className="container">
      <h2>Заказы ресторана</h2>
      {restaurants.length > 1 && (
        <select
          value={selectedId ?? ""}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setPage(1);
          }}
        >
          {restaurants.map((restaurant) => (
            <option key={restaurant.id} value={restaurant.id}>
              {restaurant.name}
            </option>
          ))}
        </select>
      )}

      {orders.length === 0 ? (
        <p>Заказов пока нет</p>
      ) : (
        orders.map((order) => {
          const action = ownerActions[order.status];

          return (
            <div key={order.id} className="order-card">
              <h3>Заказ #{order.id.slice(0, 8)}</h3>
              <p>Статус: {statusLabels[order.status] || order.status}</p>

              {action && (
                <button
                  onClick={() => handleChangeStatus(order.id, action.next)}
                >
                  {action.label}
                </button>
              )}
              {order.status === "ready" && (
                <button onClick={() => handleAssignCourier(order.id)}>
                  Передать курьеру
                </button>
              )}
              <p>
                Клиент: {order.client_name}, {order.client_phone}
              </p>
              <p>Адрес: {order.delivery_address}</p>
              {order.customer_comment && (
                <p>Комментарий: {order.customer_comment}</p>
              )}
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
          );
        })
      )}
      {totalPages > 1 && (
        <div>
          <button disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            Назад
          </button>
          <span> Страница {page} из {totalPages} </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Вперёд
          </button>
        </div>
      )}
    </div>
  );
}

export default OwnerOrders;
