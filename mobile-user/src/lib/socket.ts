import { io, Socket } from 'socket.io-client';
import { supabase } from './supabase';

let socketInstance: Socket | null = null;
const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'https://dukan-bari-backend.onrender.com';

export const getSocket = async (): Promise<Socket> => {
  if (socketInstance && socketInstance.connected) {
    return socketInstance;
  }

  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token || 'customer_mobile_guest';

  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1000,
    });

    socketInstance.on('connect', () => {
      console.log('[User Socket] Connected with ID:', socketInstance?.id);
    });

    socketInstance.on('connect_error', (err) => {
      console.warn('[User Socket] Connect error:', err.message);
    });
  } else if (!socketInstance.connected) {
    socketInstance.auth = { token };
    socketInstance.connect();
  }

  return socketInstance;
};

export const joinConversation = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('join_conversation', { conversationId });
};

export const leaveConversation = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('leave_conversation', { conversationId });
};

export const sendChatMessage = async (payload: {
  conversationId: string;
  content: string;
  messageType?: 'text' | 'image' | 'price_quote';
  mediaUrl?: string;
  metadata?: any;
}) => {
  const socket = await getSocket();
  socket.emit('send_message', payload);
};
