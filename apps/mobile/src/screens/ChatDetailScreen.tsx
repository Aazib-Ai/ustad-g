/**
 * ChatDetailScreen — Premium Real-Time Chat Detail screen
 * Used by both Customers and Providers to communicate in real time.
 * Automatically hooks up to Supabase Realtime subscription to receive messages instantly.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Linking,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '../theme';

interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  booking_id: string | null;
  text: string;
  is_read: boolean;
  created_at: string;
}

export default function ChatDetailScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const params = useLocalSearchParams<{
    bookingId?: string;
    senderId?: string;
    receiverId?: string;
    receiverName?: string;
    receiverPhone?: string;
  }>();

  const bookingId = params.bookingId || null;
  const senderId = user?.id || params.senderId;
  const receiverId = params.receiverId;
  const receiverName = params.receiverName || 'Support Provider';
  const receiverPhone = params.receiverPhone || '';

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // Track keyboard for manual offset (Expo Go doesn't support adjustResize)
  const [kbVisible, setKbVisible] = useState(false);
  const [kbHeight, setKbHeight] = useState(0);
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKbVisible(true);
        setKbHeight(e.endCoordinates.height);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      },
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKbVisible(false);
        setKbHeight(0);
      },
    );
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  // 1. Initial Load of Messages
  useEffect(() => {
    if (!senderId || !receiverId) return;
    loadMessages();
  }, [senderId, receiverId, bookingId]);

  // 2. Real-Time Subscription
  useEffect(() => {
    if (!senderId || !receiverId) return;

    const channel = supabase
      .channel(`chat_${senderId}_${receiverId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload) => {
          const newMsg = payload.new as ChatMessage;
          
          // Check if the message belongs to this conversation session
          const isBelonging =
            (newMsg.sender_id === senderId && newMsg.receiver_id === receiverId) ||
            (newMsg.sender_id === receiverId && newMsg.receiver_id === senderId);

          if (isBelonging) {
            setMessages((prev) => {
              // Avoid duplicates
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });

            // If it's a message received from the other user, mark as read
            if (newMsg.sender_id === receiverId) {
              markAsRead(newMsg.id);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [senderId, receiverId]);

  // 3. Mark messages as read on screen open
  useEffect(() => {
    if (!receiverId || !senderId) return;
    try {
      supabase
        .from('chat_messages')
        .update({ is_read: true })
        .eq('sender_id', receiverId)
        .eq('receiver_id', senderId)
        .eq('is_read', false)
        .then(({ error }) => {
          if (error) console.warn('[Chat] Mark read failed:', error.message);
        });
    } catch (e) {
      // Table may not exist — silently ignore
    }
  }, [receiverId, senderId]);

  const loadMessages = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('chat_messages')
        .select('*')
        .or(`and(sender_id.eq.${senderId},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${senderId})`);

      if (bookingId) {
        query = query.eq('booking_id', bookingId);
      }

      const { data, error } = await query.order('created_at', { ascending: true });

      if (error) {
        console.warn('[Chat] Load messages error:', error.message, error.code);
        // Table might not exist — just show empty chat
        setMessages([]);
      } else {
        setMessages(data || []);
      }
    } catch (err: any) {
      console.warn('[Chat] Failed to load messages:', err.message);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (msgId: string) => {
    await supabase
      .from('chat_messages')
      .update({ is_read: true })
      .eq('id', msgId);
  };

  const handleSend = async () => {
    if (!inputText.trim() || !senderId || !receiverId) return;

    const msgText = inputText.trim();
    setInputText('');
    setSending(true);

    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          sender_id: senderId,
          receiver_id: receiverId,
          booking_id: bookingId,
          text: msgText,
          is_read: false,
        })
        .select()
        .single();

      if (error) throw error;

      // Optimistically append message to screen to ensure absolute snappiness
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev;
        return [...prev, data];
      });
    } catch (err: any) {
      console.warn('Failed to send message:', err.message);
    } finally {
      setSending(false);
    }
  };

  const handleCall = () => {
    if (!receiverPhone) {
      alert('Phone number not available for this contact.');
      return;
    }
    Linking.openURL(`tel:${receiverPhone}`);
  };

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMe = item.sender_id === senderId;
    return (
      <View style={[s.msgWrapper, isMe ? s.msgRight : s.msgLeft]}>
        {!isMe && (
          <View style={s.avatarMin}>
            <Text style={s.avatarMinText}>{receiverName.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={[s.bubble, isMe ? s.bubbleMe : s.bubbleOther, shadows.sm]}>
          <Text style={[s.msgText, isMe ? s.textMe : s.textOther]}>{item.text}</Text>
          <View style={s.metaRow}>
            <Text style={[s.msgTime, isMe ? s.timeMe : s.timeOther]}>{formatTime(item.created_at)}</Text>
            {isMe && (
              <Feather
                name="check"
                size={12}
                color={item.is_read ? '#4CD964' : colors.textTertiary}
                style={{ marginLeft: 4 }}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* HEADER */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <View style={s.header}>
          <Pressable style={s.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={colors.textPrimary} />
          </Pressable>
          
          <View style={s.headerTitleArea}>
            <Text style={s.headerName}>{receiverName}</Text>
            <Text style={s.headerStatus}>
              {receiverPhone ? 'Tap call icon to contact' : 'Online'}
            </Text>
          </View>

          {!!receiverPhone && (
            <Pressable style={s.callBtn} onPress={handleCall}>
              <Feather name="phone" size={18} color={colors.primary} />
            </Pressable>
          )}
        </View>
      </SafeAreaView>

      {/* MESSAGES LIST */}
      {loading ? (
        <View style={s.loadingWrap}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={s.loadingText}>Connecting to chat...</Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={[s.listContent, messages.length === 0 && { flex: 1, justifyContent: 'center' }]}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => messages.length > 0 && flatListRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => messages.length > 0 && flatListRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <View style={s.emptyChat}>
              <View style={s.emptyChatIcon}>
                <Feather name="message-circle" size={32} color={colors.accent} />
              </View>
              <Text style={s.emptyChatTitle}>Start the conversation</Text>
              <Text style={s.emptyChatSub}>Send a message to {receiverName}</Text>
            </View>
          }
        />
      )}

      {/* INPUT BAR — manual keyboard offset */}
      <View style={[s.inputBar, shadows.lg, { marginBottom: kbVisible ? kbHeight + 20 : 0 }]}>
          <TextInput
            style={s.input}
            placeholder="Type a message..."
            placeholderTextColor={colors.textTertiary}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={handleSend}
            maxLength={1000}
          />
          <Pressable
            style={[s.sendBtn, (!inputText.trim() || sending) && s.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!inputText.trim() || sending}
          >
            <Feather
              name="send"
              size={18}
              color={inputText.trim() ? colors.primary : colors.textTertiary}
            />
          </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  
  /* Header styling */
  headerSafe: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerTitleArea: {
    flex: 1,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textTertiary,
    marginTop: 1,
  },
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* List & Loaders */
  listContent: {
    padding: spacing.md,
    paddingBottom: 24,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },

  /* Empty Chat */
  emptyChat: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 40,
  },
  emptyChatIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyChatTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyChatSub: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },

  /* Message Bubble layouts */
  msgWrapper: {
    flexDirection: 'row',
    marginBottom: 14,
    alignItems: 'flex-end',
    maxWidth: '82%',
  },
  msgLeft: {
    alignSelf: 'flex-start',
    gap: 8,
  },
  msgRight: {
    alignSelf: 'flex-end',
  },
  avatarMin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.accentSoft,
  },
  avatarMinText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.accentDeep,
  },
  bubble: {
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  bubbleMe: {
    backgroundColor: colors.accent,
    borderBottomRightRadius: 2,
  },
  bubbleOther: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 20,
  },
  textMe: {
    color: colors.primary,
    fontWeight: '700',
  },
  textOther: {
    color: colors.textPrimary,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  msgTime: {
    fontSize: 9,
    fontWeight: '600',
  },
  timeMe: {
    color: colors.textSecondary,
  },
  timeOther: {
    color: colors.textTertiary,
  },

  /* Input bar */
  inputBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: colors.border,
  },
});
