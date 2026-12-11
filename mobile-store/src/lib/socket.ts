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

  const token = (await getStoredToken()) || 'shopkeeper_mobile_guest';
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
      console.log('[Shopkeeper Socket] Connected with ID:', socketInstance?.id);
    });

    socketInstance.on('connect_error', (err) => {
      console.warn('[Shopkeeper Socket] Connect error:', err.message);
    });
  } else if (!socketInstance.connected) {
    socketInstance.auth = { token };
    socketInstance.connect();
  }

  return socketInstance;
};

export const joinStoreRoom = async (storeId: string) => {
  const socket = await getSocket();
  socket.emit('join_store', storeId);
};

export const toggleStoreLiveStatus = async (storeId: string, isOpen: boolean) => {
  const socket = await getSocket();
  socket.emit('toggle_store_status', { storeId, isOpen });
};

export const joinConversation = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('join_conversation', conversationId);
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
    sender_role: 'dukandar',
    media_url: payload.mediaUrl,
    media_type: payload.mediaType || 'none'
  });
};

export const emitTyping = async (conversationId: string, userName?: string) => {
  const socket = await getSocket();
  socket.emit('typing', { conversation_id: conversationId, sender_role: 'dukandar', userName });
};

export const emitStopTyping = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('stop_typing', { conversation_id: conversationId, sender_role: 'dukandar' });
};

export const emitMarkSeen = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('mark_seen', { conversation_id: conversationId, viewer_role: 'dukandar' });
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};
