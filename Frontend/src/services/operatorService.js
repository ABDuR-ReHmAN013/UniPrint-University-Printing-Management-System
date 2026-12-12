import { api } from "./api";
export const operator = {
  status: (id, status, reason) =>
    api.patch("/orders/" + id + "/status", { status, reason }),
  verify: (id, code) => api.post("/orders/" + id + "/verify-pickup", { code }),
  collect: (id, body) => api.post("/orders/" + id + "/collect", body),
  download: async (order) => {
    const blob = await api.get(
      "/documents/" + order.document_id + "/download",
      { responseType: "blob" },
    );
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = order.original_name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  },
};
