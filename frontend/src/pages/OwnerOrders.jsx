import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import OrderCard from "../components/OrderCard";
import { ownerActions } from "../utils/orderStatus";
import "./Orders.css";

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
    }
  }, [selectedId, page]);

  const selectedRestaurant = restaurants.find((restaurant) => restaurant.id === selectedId);
  const showOrders = !loading && !error && Boolean(selectedRestaurant);

  return (
    <main className="container orders-page">
      <h1 className="page-title">Заказы ресторана</h1>
      {restaurants.length > 1 && (
        <label className="order-restaurant-filter">
          Ресторан
          <select
            value={selectedId ?? ""}
            disabled={loading}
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
        </label>
      )}

      {loading && <p className="loading">Загрузка заказов...</p>}
      {error && <p className="error">Ошибка: {error}</p>}
      {!loading && !error && restaurants.length === 0 && (
        <p className="empty">У вас еще нет ресторанов</p>
      )}
      {showOrders && orders.length === 0 && (
        <p className="empty">Заказов пока нет</p>
      )}

      {showOrders && orders.map((order) => {
        const action = ownerActions[order.status];

        return (
          <OrderCard
            key={order.id}
            order={order}
            restaurantName={selectedRestaurant.name}
            showCustomer
            actions={
              <>
                {action && (
                  <button
                    type="button"
                    className="order-action"
                    onClick={() => handleChangeStatus(order.id, action.next)}
                  >
                    {action.label}
                  </button>
                )}
                {order.status === "ready" && (
                  <button
                    type="button"
                    className="order-action"
                    onClick={() => handleAssignCourier(order.id)}
                  >
                    Передать курьеру
                  </button>
                )}
              </>
            }
          />
        );
      })}
      {showOrders && totalPages > 1 && (
        <div className="orders-pagination">
          <button disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            Назад
          </button>
          <span>Страница {page} из {totalPages}</span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Вперёд
          </button>
        </div>
      )}
    </main>
  );
}

export default OwnerOrders;
