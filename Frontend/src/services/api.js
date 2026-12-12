import axios from "axios";
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
  withCredentials: true,
  timeout: 30000,
  headers: { "X-UniPrint-Request": "1" },
});
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config.url.startsWith("/auth/")
    )
      window.dispatchEvent(new Event("uniprint-session-expired"));
    return Promise.reject(
      Object.assign(
        new Error(
          error.response?.data?.error ||
            "Could not reach UniPrint. Check your connection and try again.",
        ),
        { status: error.response?.status },
      ),
    );
  },
);
