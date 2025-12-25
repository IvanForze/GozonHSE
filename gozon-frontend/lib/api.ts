import axios from "axios";

const API_URL = "http://localhost:5000";

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

export const paymentsApi = {
  createAccount: (userId: string) => api.post("/payments/account", { userId }),
  deposit: (userId: string, amount: number) => api.post("/payments/deposit", { userId, amount }),
  getBalance: (userId: string) => api.get(`/payments/${userId}`),
};

export const ordersApi = {
  create: (userId: string, amount: number) => api.post("/orders", { userId, amount }),
  list: (userId: string) => api.get(`/orders/user/${userId}`),
  get: (id: string) => api.get(`/orders/${id}`),
};
