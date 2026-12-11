import { queryClient } from '@/lib/queryClient';
import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';

let socketInstance = null;

export const useSocket = () => {
  const { isAuthenticated, user, token } = useAuthStore();
  const { addNotification, setUnreadCount } = useNotificationStore();
  const initialized = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !user || initialized.current) return;

    initialized.current = true;

    socketInstance = io(
      import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || window.location.origin,
      {
        auth: { token: useAuthStore.getState().token },
        withCredentials: true,
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      }
    );

    socketInstance.on('notification', (notification) => {
      addNotification(notification);
      queryClient.invalidateQueries({queryKey:['notification-center']});
      queryClient.invalidateQueries({queryKey:['notifications']});
      // Browser notification if permission granted
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/favicon.svg',
        });
      }
    });

    return () => {
      if (socketInstance) {
        socketInstance.disconnect();
        socketInstance = null;
        initialized.current = false;
      }
    };
  }, [isAuthenticated, user?._id, token]);

  return socketInstance;
};

export const getSocket = () => socketInstance;