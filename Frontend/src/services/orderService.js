import { api } from "./api";
export const orders = {
  upload: (file) => {
    const data = new FormData();
    data.append("file", file);
    return api.post("/documents", data);
  },
  quote: (p) => api.post("/orders/quote", p),
  confirm: (p) => api.post("/orders", p),
  cancel: (id) => api.patch("/orders/" + id + "/cancel"),
  detail: (id) => api.get("/orders/" + id),
};
