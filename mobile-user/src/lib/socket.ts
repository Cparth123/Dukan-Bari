import { io, Socket } from 'socket.io-client';
import { getStoredToken, getBaseUrl } from './api';
import { Platform } from 'react-native';

let socketInstance: Socket | null = null;

export const LIVE_SOCKET_URL = 'https://dukan-bari-backend.onrender.com';

const getSocketUrl = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location && window.location.hostname === 'localhost') {
    return 'http://localhost:5000';
  }
  const activeApiBase = getBaseUrl().replace('/api', '');
  if (activeApiBase && activeApiBase.startsWith('http')) {
    return activeApiBase;
  }
  if (process.env.EXPO_PUBLIC_SOCKET_URL) {
    return process.env.EXPO_PUBLIC_SOCKET_URL;
  }
  return LIVE_SOCKET_URL;
};

export const getSocket = async (): Promise<Socket> => {
  if (socketInstance && socketInstance.connected) {
    return socketInstance;
  }

  const token = (await getStoredToken()) || 'customer_mobile_guest';
  const socketUrl = getSocketUrl();

  if (!socketInstance) {
    socketInstance = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1000,
    });

    socketInstance.on('connect', () => {
      console.log('[Customer Socket] Connected with ID:', socketInstance?.id);
    });

    socketInstance.on('connect_error', (err) => {
      console.warn('[Customer Socket] Connect error:', err.message);
    });
  } else if (!socketInstance.connected) {
    socketInstance.auth = { token };
    socketInstance.connect();
  }

  return socketInstance;
};

export const joinConversation = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('join_conversation', conversationId);
};

export const leaveConversation = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('leave_conversation', conversationId);
};

export const sendChatMessage = async (payload: {
  conversationId: string;
  content: string;
  senderId?: string;
  mediaUrl?: string;
  mediaType?: string;
}) => {
  const socket = await getSocket();
  socket.emit('send_message', {
    conversation_id: payload.conversationId,
    text: payload.content,
    sender_id: payload.senderId,
    sender_role: 'customer',
    media_url: payload.mediaUrl,
    media_type: payload.mediaType || 'none'
  });
};

export const emitTyping = async (conversationId: string, userName?: string) => {
  const socket = await getSocket();
  socket.emit('typing', { conversation_id: conversationId, sender_role: 'customer', userName });
};

export const emitStopTyping = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('stop_typing', { conversation_id: conversationId, sender_role: 'customer' });
};

export const emitMarkSeen = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('mark_seen', { conversation_id: conversationId, viewer_role: 'customer' });
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};
