


export const BASE_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1")
    ? "http://localhost:5001"
    : "https://yare-server-i3th.onrender.com");

// https://yare-server-i3th.onrender.com
//`http://localhost:5001`


//`http://localhost:5001/`

