import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
  const token = localStorage.getItem("token");
  const url = error.config?.url ?? "";
  const isAuthRequest =
    url.includes("/users/login") || url.includes("/users/register");
  if (error.response?.status === 401 && !isAuthRequest && token) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login?expired=1";
  }
  return Promise.reject(error);
});

export default api;


