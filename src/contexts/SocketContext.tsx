import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { io, Socket } from "socket.io-client";
import { BASE_URL } from "../lib/baseUrl";
import { getFreshAccessToken, hasSessionHint } from "../lib/authSession";

type SocketContextType = { socket: Socket | null };
const SocketContext = createContext<SocketContextType>({ socket: null });
export const useSocket = () => useContext(SocketContext);

/**
 * One shared Socket.io connection. The server requires the JWT on connect
 * (`auth.token`), so we only connect while signed in, and every (re)connect asks for a
 * fresh access token (renewed from the refresh cookie when the 15-minute one has expired).
 */
export const SocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    const s = io(BASE_URL, {
      transports: ["websocket"],
      autoConnect: false,
      auth: (cb) => {
        getFreshAccessToken()
          .then((token) => cb({ token: token || "" }))
          .catch(() => cb({ token: "" }));
      },
    });
    setSocket(s);

    const tryConnect = () => {
      const signedIn = hasSessionHint();
      if (signedIn && !s.connected && !s.active) s.connect();
      if (!signedIn && s.connected) s.disconnect();
    };
    tryConnect();
    // Picks the connection up right after sign-in (the page is not reloaded then).
    const timer = window.setInterval(tryConnect, 2500);
    return () => {
      window.clearInterval(timer);
      s.disconnect();
    };
  }, []);

  return <SocketContext.Provider value={{ socket }}>{children}</SocketContext.Provider>;
};
