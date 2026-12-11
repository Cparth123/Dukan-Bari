import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  StatusBar,
} from 'react-native';
import { ArrowLeft, Send, Sparkles, RefreshCw, Check, CheckCheck } from 'lucide-react-native';
import { THEME } from '../theme/designSystem';
import { useAuth } from '../context/AuthContext';
import { useResponsive } from '../utils/responsive';
import { getSocket, sendChatMessage, emitTyping, emitStopTyping, emitMarkSeen } from '../lib/socket';
import { api } from '../lib/api';
import { SkeletonBox } from '../components/SkeletonLoader';

interface ChatMsg {
  id: string;
  sender_role: 'customer' | 'dukandar';
  text: string;
  is_read?: boolean;
  created_at: string;
  time?: string;
}

export default function LiveChatScreen({ route, navigation }: any) {
  const { storeId, storeName, initialMsg } = route.params || {};
  const { user } = useAuth();

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [inputText, setInputText] = useState(initialMsg || '');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [sending, setSending] = useState(false);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const typingTimeoutRef = useRef<any>(null);
  const convIdRef = useRef<string | null>(null);

  const loadChatMessages = async (convId: string) => {
    const msgRes = await api.conversations.getMessages(convId).catch(() => ({ messages: [] }));
    if (msgRes?.messages) {
      setMessages(
        msgRes.messages.map((m: any) => ({
          id: m.id,
          sender_role: m.sender_role || (m.sender_id === user?.id ? 'customer' : 'dukandar'),
          text: m.text,
          is_read: Boolean(m.is_read),
          created_at: m.created_at || new Date().toISOString(),
          time: new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }))
      );
      emitMarkSeen(convId).catch(() => {});
      api.conversations.markSeen(convId).catch(() => {});
    }
  };

  useEffect(() => {
    let isMounted = true;
    let socket: any = null;

    const initChat = async () => {
      try {
        if (!storeId) {
          setLoading(false);
          return;
        }

        const convRes = await api.conversations.create(storeId).catch(() => null);
        const conv = convRes?.conversation;
        const convId = conv?.id || `conv_${storeId}_${user?.id || 'guest'}`;
        convIdRef.current = convId;

        if (isMounted) {
          setConversationId(convId);
        }

        if (conv?.id) {
          await loadChatMessages(conv.id);
        } else if (isMounted) {
          setMessages([
            {
              id: 'init-1',
              sender_role: 'dukandar',
              text: `Namaste! Welcome to ${storeName || 'our shop'}. How can we assist you with our products or counter services today?`,
              is_read: true,
              created_at: new Date().toISOString(),
              time: 'Just now',
            },
          ]);
        }

        socket = await getSocket();
        socket.emit('join_conversation', convId);
        if (user?.id) socket.emit('join_user', user.id);
        emitMarkSeen(convId).catch(() => {});

        const handleIncoming = (newMsg: any) => {
          if (!isMounted) return;
          if (newMsg.conversation_id && String(newMsg.conversation_id) !== String(convId)) return;
          const incomingRole = newMsg.sender_role || (newMsg.sender_id === user?.id ? 'customer' : 'dukandar');
          const incomingText = newMsg.text || newMsg.content;
          if (!incomingText) return;

          if (incomingRole === 'dukandar') {
            setIsPartnerTyping(false);
            emitMarkSeen(convId).catch(() => {});
            api.conversations.markSeen(convId).catch(() => {});
          }

          setMessages((prev) => {
            if (newMsg.id && prev.some((m) => m.id === newMsg.id)) return prev;

            const tempIdx = prev.findIndex(
              (m) => m.id.startsWith('temp_') && m.text === incomingText && m.sender_role === incomingRole
            );
            if (tempIdx !== -1) {
              const updated = [...prev];
              updated[tempIdx] = {
                id: newMsg.id || updated[tempIdx].id,
                sender_role: incomingRole,
                text: incomingText,
                is_read: Boolean(newMsg.is_read),
                created_at: newMsg.created_at || new Date().toISOString(),
                time: new Date(newMsg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              };
              return updated;
            }

            return [
              ...prev,
              {
                id: newMsg.id || String(Date.now()),
                sender_role: incomingRole,
                text: incomingText,
                is_read: Boolean(newMsg.is_read),
                created_at: newMsg.created_at || new Date().toISOString(),
                time: new Date(newMsg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ];
          });
          setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
        };

        const handleTyping = (ev: any) => {
          if (!isMounted || !ev) return;
          if (ev.conversation_id && String(ev.conversation_id) !== String(convId)) return;
          if (ev.sender_role === 'dukandar') setIsPartnerTyping(true);
        };

        const handleStopTyping = (ev: any) => {
          if (!isMounted || !ev) return;
          if (ev.conversation_id && String(ev.conversation_id) !== String(convId)) return;
          if (ev.sender_role === 'dukandar') setIsPartnerTyping(false);
        };

        const handleMessagesSeen = (ev: any) => {
          if (!isMounted || !ev) return;
          if (ev.conversation_id && String(ev.conversation_id) !== String(convId)) return;
          if (ev.viewer_role === 'dukandar' || ev.reader_id !== user?.id) {
            setMessages((prev) =>
              prev.map((m) => (m.sender_role === 'customer' ? { ...m, is_read: true } : m))
            );
          }
        };

        socket.on('new_message', handleIncoming);
        socket.on('user_typing', handleTyping);
        socket.on('user_stop_typing', handleStopTyping);
        socket.on('messages_seen', handleMessagesSeen);
      } catch (err) {
        console.warn('Chat init notice:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initChat();

    return () => {
      isMounted = false;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (socket) {
        socket.off('new_message');
        socket.off('user_typing');
        socket.off('user_stop_typing');
        socket.off('messages_seen');
        if (convIdRef.current) {
          emitStopTyping(convIdRef.current).catch(() => {});
          socket.emit('leave_conversation', convIdRef.current);
        }
      }
    };
  }, [storeId]);

  const handleManualSync = async () => {
    if (!convIdRef.current) return;
    setSyncing(true);
    try {
      await loadChatMessages(convIdRef.current);
    } finally {
      setSyncing(false);
    }
  };

  const handleTextChange = (val: string) => {
    setInputText(val);
    const activeConvId = convIdRef.current || conversationId;
    if (!activeConvId) return;
    emitTyping(activeConvId, user?.fullName).catch(() => {});
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitStopTyping(activeConvId).catch(() => {});
    }, 1600);
  };

  const handleSend = async (customText?: string) => {
    const textToSend = (customText || inputText).trim();
    if (!textToSend) return;

    setInputText('');
    setSending(true);
    const convId = convIdRef.current || conversationId || `conv_${storeId}_${user?.id || 'guest'}`;
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    emitStopTyping(convId).catch(() => {});

    const tempId = `temp_${Date.now()}`;
    const newMsgObj: ChatMsg = {
      id: tempId,
      sender_role: 'customer',
      text: textToSend,
      is_read: false,
      created_at: new Date().toISOString(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMsgObj]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      await sendChatMessage({
        conversationId: convId,
        content: textToSend,
        senderId: user?.id,
      });
    } catch (err: any) {
      console.warn('Socket send fallback to REST:', err.message);
      if (conversationId && !conversationId.startsWith('conv_')) {
        await api.conversations.sendMessage(conversationId, { text: textToSend }).catch(() => {});
      }
    } finally {
      setSending(false);
    }
  };

  const quickChips = [
    'Is this item in stock right now?',
    'Can you do home delivery?',
    'What is your best counter price?',
    'Please keep 1 pack ready for pickup',
  ];

  const { height: windowHeight, topInset, bottomInset, contentMaxWidth } = useResponsive();

  return (
    <View style={[styles.container, { minHeight: windowHeight }]}>
      <StatusBar barStyle="light-content" backgroundColor={THEME.ink} translucent={Platform.OS === 'android'} />
      {/* 1. Header Bar */}
      <View style={[styles.headerBar, { paddingTop: topInset + 6 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={20} color="#ffffff" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginHorizontal: 10 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {storeName || 'Shopkeeper Chat'}
          </Text>
          <View style={styles.liveIndicatorRow}>
            <View style={[styles.liveDot, isPartnerTyping && { backgroundColor: THEME.amber }]} />
            <Text style={styles.liveStatusText}>
              {isPartnerTyping ? 'Shopkeeper is typing...' : 'Direct Socket Live Active'}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.backBtn} onPress={handleManualSync} disabled={syncing}>
          {syncing ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <RefreshCw size={18} color="#ffffff" />
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' }}
      >
        {/* 2. Messages List */}
        {loading ? (
          <View style={{ padding: 16, gap: 12, flex: 1 }}>
            <SkeletonBox width="70%" height={48} borderRadius={16} />
            <SkeletonBox width="62%" height={48} borderRadius={16} style={{ alignSelf: 'flex-end' }} />
            <SkeletonBox width="78%" height={54} borderRadius={16} />
          </View>
        ) : (
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={styles.messagesContainer}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((m) => {
              const isMe = m.sender_role === 'customer';
              return (
                <View
                  key={m.id}
                  style={[
                    styles.messageRow,
                    isMe ? styles.messageRowMe : styles.messageRowOther,
                  ]}
                >
                  <View
                    style={[
                      styles.bubble,
                      isMe ? styles.bubbleMe : styles.bubbleOther,
                    ]}
                  >
                    <Text
                      style={[
                        styles.bubbleText,
                        isMe ? styles.bubbleTextMe : styles.bubbleTextOther,
                      ]}
                    >
                      {m.text}
                    </Text>
                    <View style={styles.metaFooterRow}>
                      <Text
                        style={[
                          styles.timeText,
                          isMe ? styles.timeTextMe : styles.timeTextOther,
                        ]}
                      >
                        {m.time || 'Just now'}
                      </Text>
                      {isMe && (
                        <View style={styles.seenWrap}>
                          {m.is_read ? (
                            <>
                              <CheckCheck size={12} color={THEME.amber} />
                              <Text style={styles.seenText}>Seen</Text>
                            </>
                          ) : (
                            <Check size={12} color="#B8B3A8" />
                          )}
                        </View>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
            {isPartnerTyping && (
              <View style={[styles.messageRow, styles.messageRowOther]}>
                <View style={[styles.bubble, styles.bubbleOther]}>
                  <Text style={[styles.bubbleText, styles.bubbleTextOther, { fontStyle: 'italic', color: THEME.muted }]}>
                    Shopkeeper is typing...
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>
        )}

        {/* 3. Quick Chips Row */}
        <View style={styles.quickChipsWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {quickChips.map((chip, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.chipBtn}
                onPress={() => handleSend(chip)}
              >
                <Sparkles size={11} color={THEME.crimson} />
                <Text style={styles.chipText}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* 4. Bottom Input Bar */}
        <View style={[styles.inputBar, { paddingBottom: Math.max(bottomInset, 10) }]}>
          <TextInput
            style={styles.textInput}
            placeholder="Ask price quote, consultation or pickup..."
            placeholderTextColor="#94a3b8"
            value={inputText}
            onChangeText={handleTextChange}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            onPress={() => handleSend()}
            disabled={!inputText.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Send size={18} color="#ffffff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  headerBar: {
    backgroundColor: THEME.ink,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    padding: 6,
  },
  headerTitle: {
    fontFamily: THEME.displayFont,
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  liveIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.emerald,
  },
  liveStatusText: {
    color: '#D6D3CD',
    fontSize: 10,
    fontWeight: '600',
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 12,
    color: THEME.muted,
    fontWeight: '600',
  },
  messagesContainer: {
    padding: 14,
    paddingBottom: 16,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  messageRowMe: {
    justifyContent: 'flex-end',
  },
  messageRowOther: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  bubbleMe: {
    backgroundColor: THEME.ink,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: THEME.card,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  bubbleText: {
    fontSize: 13,
    lineHeight: 18,
  },
  bubbleTextMe: {
    color: '#ffffff',
    fontWeight: '600',
  },
  bubbleTextOther: {
    color: THEME.ink,
    fontWeight: '500',
  },
  timeText: {
    fontSize: 9,
    marginTop: 4,
    textAlign: 'right',
  },
  timeTextMe: {
    color: '#D6D3CD',
  },
  timeTextOther: {
    color: THEME.muted,
  },
  quickChipsWrapper: {
    backgroundColor: THEME.card,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: THEME.border,
  },
  chipsScroll: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.crimsonSoft,
    borderWidth: 1,
    borderColor: '#F4CFC9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  chipText: {
    fontSize: 11,
    color: THEME.crimson,
    fontWeight: '700',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderColor: THEME.border,
    gap: 8,
  },
  textInput: {
    flex: 1,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: THEME.ink,
    maxHeight: 90,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.crimson,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#C9C4BA',
  },
  metaFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 4,
  },
  seenWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  seenText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: THEME.amber,
  },
});

