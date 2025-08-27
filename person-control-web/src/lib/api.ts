import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL, // http://localhost:8000
  withCredentials: false, // usando JWT no header, não cookie // true se usar cookies/sessions
});

// Interceptor para token Bearer (se usar JWT)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pc_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
