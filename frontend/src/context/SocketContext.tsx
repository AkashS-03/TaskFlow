import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { SOCKET_BASE_URL } from '@/lib/api';
import { useAuth } from './AuthContext';
import type { AppNotification, Task } from '@/types';

interface SocketContextValue {
  isConnected: boolean;
  notifications: AppNotification[];
  unreadCount: number;
  markAllRead: () => void;
  clearNotifications: () => void;
  pushNotification: (title: string, message: string) => void;
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const pushNotification = useCallback((title: string, message: string) => {
    setNotifications((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        message,
        createdAt: new Date().toISOString(),
        read: false,
      },
      ...prev.slice(0, 19),
    ]);
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  useEffect(() => {
    if (!user) {
      setIsConnected(false);
      return;
    }

    const socket: Socket = io(SOCKET_BASE_URL || undefined, {
      withCredentials: true,
      transports: ['polling', 'websocket'],
    });

    const invalidateAll = () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
    };

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    socket.on('task:created', (task: Task) => {
      invalidateAll();
      pushNotification('Task created', `"${task.title}" added to your workspace.`);
    });

    socket.on('task:updated', (task: Task) => {
      invalidateAll();
      if (task.status === 'COMPLETED') {
        pushNotification('Task completed', `Nice work! "${task.title}" was completed.`);
      }
    });

    socket.on('task:deleted', () => {
      invalidateAll();
    });

    socket.on('category:updated', () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    });

    socket.on('category:deleted', () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    });

    return () => {
      socket.disconnect();
      setIsConnected(false);
    };
  }, [user, queryClient, pushNotification]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        notifications,
        unreadCount,
        markAllRead,
        clearNotifications,
        pushNotification,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return ctx;
}

