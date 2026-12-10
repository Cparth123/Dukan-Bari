import { io, Socket } from 'socket.io-client';

/**
 * Node.js Socket.io Real-time Client for Dukan Bari Web
 * Connects directly to backend Socket.io server (http://localhost:5000)
 */

let socketInstance: Socket | null = null;
const eventHandlers: Map<string, Set<(data: any) => void>> = new Map();

export const getSocketUrl = (): string => {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
  }
  return 'http://localhost:5000';
};

export const getSocket = async (): Promise<any> => {
  if (typeof window === 'undefined') {
    return {
      connected: false,
      on: () => {},
      off: () => {},
      emit: () => {},
      disconnect: () => {}
    };
  }

  if (!socketInstance) {
    const token = localStorage.getItem('token') || localStorage.getItem('dukan_bari_jwt') || '';
    const socketUrl = getSocketUrl();

    socketInstance = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: 5,
    });

    socketInstance.on('connect', () => {
      console.log('[Socket.io Web] Connected successfully:', socketInstance?.id);
      triggerEvent('connect', { id: socketInstance?.id });
    });

    socketInstance.on('new_message', (msg) => {
      triggerEvent('receive_message', msg);
      triggerEvent('new_message', msg);
    });

    socketInstance.on('user_typing', (data) => {
      triggerEvent('typing', data);
    });

    socketInstance.on('store_status_changed', (data) => {
      triggerEvent('store_status_changed', data);
    });

    socketInstance.on('incoming_enquiry', (data) => {
      triggerEvent('incoming_enquiry', data);
    });

    socketInstance.on('new_enquiry_bid', (data) => {
      triggerEvent('new_enquiry_bid', data);
    });

    socketInstance.on('disconnect', () => {
      triggerEvent('disconnect', {});
    });
  }

  return {
    connected: socketInstance?.connected || false,
    id: socketInstance?.id || 'socket_client',
    on: (event: string, callback: (data: any) => void) => {
      if (!eventHandlers.has(event)) {
        eventHandlers.set(event, new Set());
      }
      eventHandlers.get(event)!.add(callback);
      socketInstance?.on(event, callback);
    },
    off: (event: string, callback: (data: any) => void) => {
      eventHandlers.get(event)?.delete(callback);
      socketInstance?.off(event, callback);
    },
    emit: (event: string, data: any, ack?: (res: any) => void) => {
      socketInstance?.emit(event, data, ack);
    },
    disconnect: () => {
      disconnectSocket();
    },
  };
};

function triggerEvent(event: string, data: any) {
  const handlers = eventHandlers.get(event);
  if (handlers) {
    handlers.forEach((fn) => {
      try {
        fn(data);
      } catch (e) {
        console.error(`Error in Socket.io handler for ${event}:`, e);
      }
    });
  }
}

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
  messageType?: 'text' | 'image' | 'video' | 'price_quote';
  mediaUrl?: string;
  senderId?: string;
  senderRole?: 'customer' | 'dukandar';
  metadata?: any;
  messageId?: string;
}) => {
  const socket = await getSocket();
  socket.emit('send_message', {
    id: payload.messageId,
    conversation_id: payload.conversationId,
    text: payload.content,
    media_url: payload.mediaUrl,
    media_type: payload.messageType || 'none',
    sender_id: payload.senderId,
    sender_role: payload.senderRole || 'customer',
    metadata: payload.metadata
  });
};

export const sendTypingStatus = async (conversationId: string, isTyping: boolean, userName?: string) => {
  const socket = await getSocket();
  socket.emit(isTyping ? 'typing' : 'stop_typing', { conversation_id: conversationId, userName });
};

export const emitStoreStatusToggle = async (storeId: string, isOpen: boolean) => {
  const socket = await getSocket();
  socket.emit('toggle_store_status', { storeId, isOpen });
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
  eventHandlers.clear();
};
