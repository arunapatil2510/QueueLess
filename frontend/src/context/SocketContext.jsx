import { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './useAuth';
import { SocketContext } from './useSocket';

function getSocketServerUrl() {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }
  const apiUrl =
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  return apiUrl.replace(/\/api\/?$/, '');
}

export function SocketProvider({ children }) {
  const { isAuthenticated, token } = useAuth();
  const [isConnected, setIsConnected] = useState(false);

  const socket = useMemo(() => {
    if (!isAuthenticated || !token) {
      return null;
    }

    return io(getSocketServerUrl(), {
      autoConnect: false,
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }, [isAuthenticated, token]);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);
    const handleConnectError = () => setIsConnected(false);

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.connect();

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.disconnect();
      setIsConnected(false);
    };
  }, [socket]);

  const subscribeToDepartment = useCallback(
    (departmentId) => {
      if (!socket || !departmentId) return;
      socket.emit('department:subscribe', { departmentId });
    },
    [socket]
  );

  const unsubscribeFromDepartment = useCallback(
    (departmentId) => {
      if (!socket || !departmentId) return;
      socket.emit('department:unsubscribe', { departmentId });
    },
    [socket]
  );

  const value = {
    socket,
    isConnected,
    subscribeToDepartment,
    unsubscribeFromDepartment,
  };

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}
