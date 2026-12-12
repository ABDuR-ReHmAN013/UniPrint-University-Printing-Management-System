import { api } from "./api";
export const authService = {
  me: () => api.get("/auth/me"),
  login: (p) => api.post("/auth/login", p),
  register: (p) => api.post("/auth/register", p),
  logout: () => api.post("/auth/logout"),
  change: (p) => api.post("/auth/change-password", p),
  profile: (p) => api.patch("/users/profile", p),
  forgot: (p) => api.post("/auth/forgot-password", p),
  reset: (p) => api.post("/auth/reset-password", p),
};
