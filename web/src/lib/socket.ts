import { supabase } from './supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Native Supabase Realtime Engine for Dukan Bari Web
 * Replaces external Socket.io with built-in Supabase WebSockets.
 * Provides instant client-to-client broadcasts and live message change feeds with ZERO external server dependency.
 */

let realtimeChannel: RealtimeChannel | null = null;
const eventHandlers: Map<string, Set<(data: any) => void>> = new Map();

/**
 * Initializes and retrieves the singleton Supabase Realtime Channel
 */
export const getSocket = async () => {
  if (!realtimeChannel) {
    realtimeChannel = supabase.channel('dukan_bari_realtime', {
      config: {
        broadcast: { ack: false, self: false },
        presence: { key: 'user' },
      },
    });

    // Listen for broadcast events from other participants
    realtimeChannel.on('broadcast', { event: 'receive_message' }, ({ payload }) => {
      triggerEvent('receive_message', payload);
    });

    realtimeChannel.on('broadcast', { event: 'typing' }, ({ payload }) => {
      triggerEvent('typing', payload);
    });

    // Also automatically listen to database changes on public.messages (instant sync)
    realtimeChannel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages' },
      (payload) => {
        triggerEvent('receive_message', payload.new);
      }
    );

    realtimeChannel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        console.log('[Supabase Realtime] Connected successfully to Dukan Bari live channel');
        triggerEvent('connect', { id: 'supabase_realtime_connected' });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.warn('[Supabase Realtime] Channel notice:', status);
        triggerEvent('connect_error', new Error(`Realtime status: ${status}`));
      }
    });
  }

  return {
    connected: true,
    id: 'supabase_realtime_client',
    on: (event: string, callback: (data: any) => void) => {
      if (!eventHandlers.has(event)) {
        eventHandlers.set(event, new Set());
      }
      eventHandlers.get(event)!.add(callback);
    },
    off: (event: string, callback: (data: any) => void) => {
      eventHandlers.get(event)?.delete(callback);
    },
    emit: (event: string, data: any) => {
      if (realtimeChannel) {
        realtimeChannel.send({
          type: 'broadcast',
          event,
          payload: data,
        });
      }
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
        console.error(`Error in Supabase Realtime handler for ${event}:`, e);
      }
    });
  }
}

/**
 * Join a real-time conversation room
 */
export const joinConversation = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('join_conversation', { conversationId });
};

/**
 * Leave a conversation room
 */
export const leaveConversation = async (conversationId: string) => {
  const socket = await getSocket();
  socket.emit('leave_conversation', { conversationId });
};

/**
 * Send real-time chat message via Supabase Realtime broadcast
 */
export const sendChatMessage = async (payload: {
  conversationId: string;
  content: string;
  messageType?: 'text' | 'image' | 'price_quote';
  mediaUrl?: string;
  metadata?: any;
  senderId?: string;
  messageId?: string;
}) => {
  const socket = await getSocket();
  socket.emit('receive_message', {
    id: payload.messageId || `${Date.now()}`,
    conversation_id: payload.conversationId,
    content: payload.content,
    message_type: payload.messageType || 'text',
    media_url: payload.mediaUrl,
    metadata: payload.metadata || {},
    sender_id: payload.senderId,
    created_at: new Date().toISOString(),
  });
};

/**
 * Broadcast typing status to participant via Supabase Realtime
 */
export const sendTypingStatus = async (conversationId: string, isTyping: boolean) => {
  const socket = await getSocket();
  socket.emit('typing', { conversationId, isTyping });
};

/**
 * Disconnect socket cleanly
 */
export const disconnectSocket = () => {
  if (realtimeChannel) {
    supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
  eventHandlers.clear();
};
