import { useEffect, useState } from "react";
import api from "../api/api";
import RestaurantCard from "../components/RestaurantCard";
import ProductCard from "../components/ProductCard";

function Home() {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const fetchRestaurants = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/restaurants?page=${page}&limit=8`);
        setRestaurants(res.data.data);
        setTotalPages(res.data.totalPages);
      } catch (err) {
        console.error("Ошибка загрузки ресторанов", err);
      } finally {
        setLoading(false);
      }
    };
    fetchRestaurants();
  }, [page]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await api.get("/products");
        setProducts(res.data.data);
      } catch (err) {
        console.error("Ошибка загрузки товаров", err);
      }
    };
    fetchProducts();
  }, []);

  if (loading) return <div>Загрузка...</div>;

  return (
    <div className="container">
      <h1 className="page-title">Рестораны</h1>
      <div className="restaurants-grid">
        {restaurants.map((restaurant) => (
          <RestaurantCard key={restaurant.id} restaurant={restaurant} />
        ))}
      </div>
      <div className="products-grid">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
      {totalPages > 1 && (
        <div className="home-pagination">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Назад
          </button>
          <span>
            {" "}
            Страница {page} из {totalPages}{" "}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Вперёд
          </button>
        </div>
      )}
    </div>
  );
}

export default Home;
