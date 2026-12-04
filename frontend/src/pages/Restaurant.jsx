import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/api";
import { useCart } from "../context/CartContext";

function Restaurant() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToCart, cart, clearCart } = useCart();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [restaurantRes, menuRes] = await Promise.all([
          api.get(`/restaurants/${id}`),
          api.get(`/restaurants/${id}/menu`),
        ]);

        setRestaurant(restaurantRes.data.data);
        setMenu(menuRes.data.data);
      } catch (err) {
        console.error("Ошибка загрузки:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  if (loading || !restaurant) {
    return (
      <main className="container">
        <p className={loading ? "loading" : "empty"}>
          {loading ? "Загрузка..." : "Ресторан не найден"}
        </p>
      </main>
    );
  }

  function handleAdd(item) {
    if (cart.length > 0 && cart[0].restaurant_id !== restaurant.id) {
      if (
        window.confirm(
          "В корзине блюда другого ресторана. Очистить корзину и добавить это блюдо?"
        )
      ) {
        clearCart();
      } else return;
    }
    addToCart({ ...item, restaurant_id: restaurant.id });
  }

  return (
    <main className="container">
      <h1 className="page-title">{restaurant.name}</h1>
      <div className="surface-card restaurant-summary">
        {restaurant.description && <p>{restaurant.description}</p>}
        <div className="restaurant-details">
          <span>Рейтинг: {restaurant.rating}</span>
          <span className="restaurant-state" data-open={restaurant.is_open}>
            {restaurant.is_open ? "Открыт" : "Закрыт"}
          </span>
        </div>
      </div>

      <h2 className="restaurant-menu-title">Меню</h2>
      {menu.length === 0 && <p className="empty">В меню пока нет блюд</p>}
      <div className="menu-grid">
        {menu.map((item) => (
          <article key={item.id} className="surface-card menu-item">
            <div className="menu-item-content">
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <p className="price">{item.price} ₽</p>
            </div>
            <button
              className="add-to-cart-button"
              onClick={() => handleAdd(item)}
              disabled={!restaurant.is_open}
            >
              {restaurant.is_open ? "В корзину" : "Ресторан закрыт"}
            </button>
          </article>
        ))}
      </div>
    </main>
  );
}

export default Restaurant;
