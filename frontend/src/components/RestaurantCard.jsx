import { Link } from "react-router-dom";

function RestaurantCard({ restaurant }) {
  return (
    <Link to={`/restaurant/${restaurant.id}`} className="restaurant-card">
      <div className="restaurant-image">
        <img
          src={restaurant.logo_url || "/placeholder.svg"}
          alt={restaurant.name}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = "/placeholder.svg";
          }}
        />
        {restaurant.is_open ? (
          <span className="badge open">🟢 Открыт</span>
        ) : (
          <span className="badge closed">🔴 Закрыт</span>
        )}
      </div>
      <div className="restaurant-info">
        <h3>{restaurant.name}</h3>
        <p className="cuisine">{restaurant.cuisine_type || "Разная кухня"}</p>
        <div className="restaurant-meta">
          <span className="rating">⭐ {restaurant.rating || 0}</span>
          <span className="reviews">
            ({restaurant.total_reviews || 0} отзывов)
          </span>
        </div>
        <p className="address">
          📍 {restaurant.address?.slice(0, 30) || "Адрес не указан"}
        </p>
      </div>
    </Link>
  );
}

export default RestaurantCard;
