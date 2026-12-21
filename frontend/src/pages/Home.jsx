import { useEffect, useState } from "react";
import api from "../api/api";
import ProductCard from "../components/ProductCard";

function Home() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(search.toLowerCase().trim()) &&
      (selectedCategory === null || product.category_id === selectedCategory)
  );

  const categories = [
    ...new Map(
      products.map((product) => [product.category_id, product.category_name])
    ),
  ];

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await api.get("/products");
        setProducts(res.data.data);
      } catch (err) {
        console.error("Ошибка загрузки товаров", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  if (loading) return <div>Загрузка...</div>;

  return (
    <div className="container">
      <input
        className="catalog-search"
        type="search"
        placeholder="Найти продукты..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <h1 className="page-title">Товары</h1>
      <div className="category-list">
        <button
          className={selectedCategory === null ? "active" : ""}
          onClick={() => setSelectedCategory(null)}
        >
          Все товары
        </button>

        {categories.map(([id, name]) => (
          <button
            key={id}
            className={selectedCategory === id ? "active" : ""}
            onClick={() => setSelectedCategory(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="products-grid">
        {filteredProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}

export default Home;
