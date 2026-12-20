import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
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
    <nav>
      <div className="nav-left">
        <Link to="/">Главная</Link>
        <Link to="/cart">Корзина</Link>
      </div>

      <div className="nav-right">
        {user ? (
          <>
            <Link to="/orders">Мои заказы</Link>
            {user.role === "admin" && (
              <Link to="/grocery/orders">Заказы магазина</Link>
            )}
            {user && user.role === "courier" && (
              <Link to="/courier/orders">Заказы курьера</Link>
            )}
            <span className="user-name">{user.full_name}</span>
            <button className="btn-danger" onClick={handleLogout}>
              Выйти
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Войти</Link>
            <Link to="/register">Регистрация</Link>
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
          <Nav />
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
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
