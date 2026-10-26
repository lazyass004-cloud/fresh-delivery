import { createContext, useState, useContext } from "react";
import api from '../api/api';
import { readJson } from "../utils/storage";

const AuthContext = createContext();

export function AuthProvider({ children }){
    const [user, setUser] = useState(() => {
        const token = localStorage.getItem('token');
        return token ? readJson('user', null) : null;
      });      

    const login = async (email, password) => {
        try {
            const res = await api.post('/users/login', {email, password});
            if(res.data.success){
                setUser(res.data.data);
                localStorage.setItem('token', res.data.token);
                localStorage.setItem('user', JSON.stringify(res.data.data));
                return {success: true};
            }
            return{success: false, error: res.data.error};
        }catch (error){
            return{success: false, error:error.response?.data?.error || 'Ошибка входа' };
        }
    };

    const register = async (email, phone, password, full_name) => {
        try{
            const res = await api.post('/users/register', {email, phone, password, full_name});
            if (res.data.success){
                return{success: true};
            }
            return{success: false, error: res.data.error};
        }catch (error){
            return {success: false, error: error.response?.data?.error || 'Ошибка регистрации'};
        }
    };

    const logout = (clearCart) => {
        setUser(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');

    if (clearCart){
        clearCart();
        localStorage.removeItem('cart');
        }
    };

    return(
        <AuthContext.Provider value={{user, login, register, logout}}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(){
    return useContext(AuthContext);
}