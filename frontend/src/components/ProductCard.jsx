import { useCart } from "../context/CartContext.jsx";

function ProductCard({ product }) {
  const { addToCart, cart, changeQuantity } = useCart();
  const cartItem = cart.find((item) => item.id === product.id);
  const handleAdd = () =>
    addToCart({
      ...product,
      availableQuantity: product.quantity,
    });
  return (
    <div className="product-card">
      <img
        className="product-image"
        src={product.image_url}
        alt={product.name}
      />
      <p className="product-name">{product.name}</p>
      <p>{product.package_label}</p>
      <p className="product-price">{Number(product.price)} ₽</p>
      <p>{product.quantity} уп</p>
      {cartItem ? (
        <div className="quantity-control">
          <button onClick={() => changeQuantity(product.id, -1)}>-</button>
          <span>{cartItem.quantity}</span>
          <button
            disabled={cartItem.quantity >= product.quantity}
            onClick={handleAdd}
          >
            +
          </button>
        </div>
      ) : (
        <button
          className="product-button"
          type="button"
          disabled={product.quantity <= 0}
          onClick={handleAdd}
        >
          В корзину
        </button>
      )}
    </div>
  );
}

export default ProductCard;
