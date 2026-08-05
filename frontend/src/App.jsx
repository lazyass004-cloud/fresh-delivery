import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import Home from './pages/Home';
import Restaurant from './pages/Restaurant';
import Login from './pages/Login';
import Register from './pages/Register';
import Cart from './pages/Cart';

function Nav() {
  const { user, logout } = useAuth();
  const {clearCart} = useCart();

  const handleLogout = () => {
    logout(clearCart);
  };

  return (
    <nav>
        <div className='nav-left'>
            <Link to="/">Главная</Link>
            <Link to="/cart">Корзина</Link>
        </div>

        <div className='nav-right'>
                {user ? (
                    <>
                    <span>{user.full_name}</span>
                    <button onClick={handleLogout}>Выйти</button>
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
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;