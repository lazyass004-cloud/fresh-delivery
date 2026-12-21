import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider, useCart } from "./context/CartContext";

import Home from "./pages/Home";
import Restaurant from "./pages/Restaurant";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Cart from "./pages/Cart";
import Orders from "./pages/Orders";
import ProtectedRoute from "./components/ProtectedRoute";
import OwnerOrders from "./pages/OwnerOrders";
import CourierOrders from "./pages/CourierOrders";
import GroceryOrders from "./pages/GroceryOrders";

function Nav() {
  const { user, logout } = useAuth();
  const { clearCart } = useCart();

  const handleLogout = () => {
    logout(clearCart);
  };

  return (
    <nav className="sidebar">
      <div className="brand">
        fresh<span>.</span>
      </div>
      <div className="nav-left">
        <NavLink to="/" end>Главная</NavLink>
        <NavLink to="/cart">Корзина</NavLink>
      </div>

      <div className="nav-right">
        {user ? (
          <>
            <NavLink to="/orders">Мои заказы</NavLink>
            {user.role === "admin" && (
              <NavLink to="/grocery/orders">Заказы магазина</NavLink>
            )}
            {user && user.role === "courier" && (
              <NavLink to="/courier/orders">Заказы курьера</NavLink>
            )}
            <span className="user-name">{user.full_name}</span>
            <button className="btn-danger" onClick={handleLogout}>
              Выйти
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Войти</NavLink>
            <NavLink to="/register">Регистрация</NavLink>
          </>
        )}
      </div>
    </nav>
  );
}

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <div className="app-shell">
            <Nav />
            <div className="app-content">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/restaurant/:id" element={<Restaurant />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/cart" element={<Cart />} />
                <Route
                  path="/grocery/orders"
                  element={
                    <ProtectedRoute roles={["admin"]}>
                      <GroceryOrders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute>
                      <Orders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/owner/orders"
                  element={
                    <ProtectedRoute roles={["restaurant_owner", "admin"]}>
                      <OwnerOrders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/courier/orders"
                  element={
                    <ProtectedRoute roles={["courier"]}>
                      <CourierOrders />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </div>
          </div>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
