/**
 * CustomerMessagesScreen — Customer's real-time messages inbox
 * Shows provider conversations with last message preview and live real-time updates.
 */

import React, { useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

interface Conversation {
  id: string; // last message ID
  otherUserId: string;
  otherUserName: string;
  otherUserPhone: string;
  lastMessage: string;
  time: string;
  unread: boolean;
  bookingId: string | null;
}

export default function CustomerMessagesScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  // Reload conversations when screen gains focus + subscribe to real-time updates
  useFocusEffect(
    useCallback(() => {
      if (!user?.id) return;

      loadConversations();

      // Subscribe to real-time chat messages to update inbox dynamically
      const channel = supabase
        .channel('realtime_customer_inbox')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'chat_messages',
          },
          () => {
            loadConversations();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }, [user?.id])
  );

  const loadConversations = async () => {
    if (!user?.id) return;

    try {
      // Load all messages involving the logged-in user, enriched with sender & receiver profiles
      const { data, error } = await supabase
        .from('chat_messages')
        .select(`
          *,
          sender:sender_id (full_name, phone, avatar_url),
          receiver:receiver_id (full_name, phone, avatar_url)
        `)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group messages by other party to build unique conversations
      const grouped: Record<string, Conversation> = {};

      (data || []).forEach((msg: any) => {
        const otherUser = msg.sender_id === user.id ? msg.receiver : msg.sender;
        const otherUserId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;

        if (!otherUser) return;

        // Since query is ordered by created_at DESC, the first message processed per user is the latest
        if (!grouped[otherUserId]) {
          grouped[otherUserId] = {
            id: msg.id,
            otherUserId,
            otherUserName: otherUser.full_name || 'Service Provider',
            otherUserPhone: otherUser.phone || '',
            lastMessage: msg.text,
            time: formatTime(msg.created_at),
            unread: msg.receiver_id === user.id && !msg.is_read,
            bookingId: msg.booking_id,
          };
        } else {
          // If we see another unread message from this user, accumulate unread state
          if (msg.receiver_id === user.id && !msg.is_read) {
            grouped[otherUserId].unread = true;
          }
        }
      });

      setConversations(Object.values(grouped));
    } catch (err: any) {
      console.warn('[Inbox] Failed to load chats:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const today = new Date();
      if (date.toDateString() === today.toDateString()) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch (e) {
      return '';
    }
  };

  const unreadCount = conversations.filter((c) => c.unread).length;

  // Header action: edit icon (no-op for now)
  const headerAction = (
    <Pressable style={s.headerActionBtn} onPress={() => {}}>
      <Feather name="edit" size={18} color={colors.textPrimary} />
    </Pressable>
  );

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Messages"
          subtitle={unreadCount > 0 ? `${unreadCount} unread chats` : 'All caught up'}
          showBack={true}
          rightElement={headerAction}
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      {loading ? (
        <View style={s.centerWrap}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={s.loadingText}>Syncing conversations...</Text>
        </View>
      ) : conversations.length === 0 ? (
        <ScrollView contentContainerStyle={s.scroll}>
          <View style={s.emptyWrap}>
            <View style={s.emptyIcon}>
              <Feather name="message-circle" size={32} color={colors.accent} />
            </View>
            <Text style={s.emptyTitle}>No messages yet</Text>
            <Text style={s.emptySub}>Messages with service providers will appear here.</Text>
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[s.messagesCard, shadows.sm]}>
            {conversations.map((msg, idx) => (
              <Pressable
                key={msg.otherUserId}
                style={[
                  s.msgRow,
                  idx < conversations.length - 1 && s.msgDivider,
                  msg.unread && s.msgUnread,
                ]}
                onPress={() => {
                  router.push({
                    pathname: '/chat-detail',
                    params: {
                      receiverId: msg.otherUserId,
                      receiverName: msg.otherUserName,
                      receiverPhone: msg.otherUserPhone,
                    },
                  });
                }}
              >
                <View style={[s.msgAvatar, msg.unread && s.msgAvatarUnread]}>
                  <Text style={s.msgAvatarText}>
                    {msg.otherUserName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={s.msgContent}>
                  <View style={s.msgTopRow}>
                    <Text style={[s.msgName, msg.unread && s.msgNameUnread]}>
                      {msg.otherUserName}
                    </Text>
                    <Text style={s.msgTime}>{msg.time}</Text>
                  </View>
                  <Text
                    style={[s.msgPreview, msg.unread && s.msgPreviewUnread]}
                    numberOfLines={1}
                  >
                    {msg.lastMessage}
                  </Text>
                </View>
                {msg.unread && <View style={s.unreadDot} />}
              </Pressable>
            ))}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.divider },
  headerActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: colors.border,
  },

  /* Scroll */
  scroll: { paddingTop: spacing.md, paddingHorizontal: spacing.md },

  /* Loading & Empty states */
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  emptyWrap: { alignItems: 'center', paddingVertical: spacing.xxl * 2 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  emptyTitle: { fontSize: typography.sizes.lg, fontWeight: '800', color: colors.textPrimary, marginBottom: spacing.xs },
  emptySub: { fontSize: typography.sizes.sm, color: colors.textSecondary, fontWeight: '500' },

  /* Messages Card */
  messagesCard: { backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  msgRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, paddingVertical: 14, paddingHorizontal: spacing.md, minHeight: 76 },
  msgDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  msgUnread: { backgroundColor: colors.accentLight + '30' },
  msgAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, flexShrink: 0 },
  msgAvatarUnread: { backgroundColor: colors.accent, borderColor: colors.accent },
  msgAvatarText: { fontSize: 18, fontWeight: '800', color: colors.primary },
  msgContent: { flex: 1 },
  msgTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  msgName: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textPrimary },
  msgNameUnread: { fontWeight: '800' },
  msgTime: { fontSize: typography.sizes.xxs, fontWeight: '500', color: colors.textTertiary },
  msgPreview: { fontSize: typography.sizes.xs, fontWeight: '500', color: colors.textTertiary },
  msgPreviewUnread: { color: colors.textSecondary, fontWeight: '700' },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
});
