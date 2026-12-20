import { useEffect, useState } from "react";

import api from "../api/api";
import OrderCard from "../components/OrderCard";
import { ownerActions } from "../utils/orderStatus";
import "./Orders.css";

function GroceryOrders() {
  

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
    async function loadGroceryOrders() {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(`/orders/grocery?page=${page}&limit=10`);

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
    loadGroceryOrders();
  }, [page]);

  const showOrders = !loading && !error;

  return (
    <main className="container orders-page">
      <h1 className="page-title">Заказы магазина</h1>

      {loading && <p className="loading">Загрузка заказов...</p>}
      {error && <p className="error">Ошибка: {error}</p>}
      
      {showOrders && orders.length === 0 && (
        <p className="empty">Заказов пока нет</p>
      )}

      {showOrders &&
        orders.map((order) => {
          const action = ownerActions[order.status];

          return (
            <OrderCard
              key={order.id}
              order={order}
              restaurantName="Fresh"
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
          <button
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Назад
          </button>
          <span>
            Страница {page} из {totalPages}
          </span>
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

export default GroceryOrders;
