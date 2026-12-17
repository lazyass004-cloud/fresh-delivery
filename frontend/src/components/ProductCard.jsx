import { useCart } from "../context/CartContext.jsx";

function ProductCard({ product }) {
  const { addToCart } = useCart();
  return (
    <div className="product-card">
      <p>{product.name}</p>
      <p>{product.package_label}</p>
      <p>{product.price} за упаковку</p>
      <p>{product.quantity} уп</p>
      <button
        type="button"
        disabled={product.quantity <= 0}
        onClick={() =>
          addToCart({
            ...product,
            availableQuantity: product.quantity,
          })
        }
      >
        В корзину
      </button>
    </div>
  );
}

export default ProductCard;
