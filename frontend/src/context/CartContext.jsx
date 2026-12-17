import { createContext, useState, useContext, useEffect } from "react";
import { readJson } from "../utils/storage";

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => readJson("cart", []));

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        if (
          typeof item.availableQuantity === "number" &&
          existing.quantity >= item.availableQuantity
        ) {
          return prev;
        }
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const changeQuantity = (id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.id !== id) {
            return i;
          }
          const nextQuantity = i.quantity + delta;
          if (
            delta > 0 &&
            typeof i.availableQuantity === "number" &&
            nextQuantity > i.availableQuantity
          ) {
            return i;
          }
          return { ...i, quantity: nextQuantity };
        })
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => setCart([]);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        changeQuantity,
        clearCart,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
