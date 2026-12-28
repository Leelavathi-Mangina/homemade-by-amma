const backendOrigin = (
  process.env.BACKEND_ORIGIN || "http://localhost:5000"
).replace(/\/+$/, "");

const API_BASE_URL =
  typeof window === "undefined"
    ? `${backendOrigin}/api`
    : "/api";

export default API_BASE_URL;
