import { statusLabels } from "../utils/orderStatus";

export default function OrderCard({
  order,
  restaurantName,
  showCustomer,
  actions,
}) {
  return (
    <article className="surface-card order-card">
      <header className="order-card-header">
        <div>
          <h2>Заказ #{order.id.slice(0, 8)}</h2>
          {restaurantName && <p>{restaurantName}</p>}
        </div>
        <p className="order-status" data-status={order.status}>
          {statusLabels[order.status] || order.status}
        </p>
      </header>

      <div className="order-details">
        {showCustomer && (
          <p>
            Клиент:{" "}
            {[order.client_name, order.client_phone].filter(Boolean).join(", ")}
          </p>
        )}
        <p>Адрес доставки: {order.delivery_address}</p>
        {showCustomer && order.customer_comment && (
          <p>Комментарий: {order.customer_comment}</p>
        )}
      </div>

      <div className="order-content">
        <h3>Содержание заказа</h3>
        <ul>
          {order.items.map((item, index) => (
            <li key={`${order.id}-${index}`}>
              <span>
                {item.item_name}
                {item.package_label && ` · ${item.package_label}`}
                <small>
                  {item.quantity} шт. × {Number(item.unit_price)} ₽
                </small>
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
        {actions}
      </footer>
    </article>
  );
}
