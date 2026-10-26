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

  if (loading) return <div>Загрузка...</div>;
  if (!restaurant) return <div>Ресторан не найден</div>;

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
    <div>
      <h1>{restaurant.name}</h1>
      <p>{restaurant.description}</p>
      <p>
        ⭐ {restaurant.rating} |{" "}
        {restaurant.is_open ? "🟢 Открыт" : "🔴 Закрыт"}
      </p>

      <h2>Меню</h2>
      <div className="menu-grid">
        {menu.map((item) => (
          <div key={item.id} className="menu-item">
            <div className="menu-item-content">
              <h3>{item.name}</h3>
              <p>{item.description}</p>
              <p>{item.price} ₽</p>
            </div>
            <button
              className="add-to-cart-button"
              onClick={() => handleAdd(item)}
              disabled={!restaurant.is_open}
            >
              {restaurant.is_open ? "В корзину" : "Ресторан закрыт"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Restaurant;
