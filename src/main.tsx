import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./styles/theme.css";
// Apply the saved theme, accent and text colours before React renders (no flash).
import { applyThemeState, readThemeState } from "./lib/theme";
applyThemeState(readThemeState());
// Installs the token refresh handling on both the shared API client and the global axios.
import "./lib/axiosInstance";
import App from "./App.tsx";
import { Provider } from "react-redux";
import store from "./store/index.ts";
import { ToastProvider } from "./contexts/ToastContext.tsx";
import { SocketProvider } from "./contexts/SocketContext.tsx";
import { ThemeProvider } from "./contexts/ThemeContext.tsx";
import { ConfirmProvider } from "./contexts/ConfirmContext.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <ToastProvider>
        <ConfirmProvider>
          <Provider store={store}>
            <SocketProvider>
              <App />
            </SocketProvider>
          </Provider>
        </ConfirmProvider>
      </ToastProvider>
    </ThemeProvider>
  </StrictMode>
);
