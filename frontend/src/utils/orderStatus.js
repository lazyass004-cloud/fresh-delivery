export const statusLabels = {
  pending: "Ожидает подтверждения",
  confirmed: "Подтверждён",
  preparing: "Готовится",
  ready: "Готов к выдаче",
  picked_up: "Курьер забрал заказ",
  delivering: "Курьер в пути",
  delivered: "Доставлен",
  cancelled: "Отменён",
};

export const ownerActions = {
  pending: { next: "confirmed", label: "Принять" },
  confirmed: { next: "preparing", label: "Начать готовить" },
  preparing: { next: "ready", label: "Готов к выдаче" },
};
