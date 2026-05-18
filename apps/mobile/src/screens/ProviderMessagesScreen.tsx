/**
 * ProviderMessagesScreen — Provider's messages inbox
 * Shows customer conversations with last message preview.
 * Consistent locked header pattern.
 */

import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LogoImage from '../components/ui/LogoImage';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

interface Message {
  id: string;
  customerName: string;
  lastMessage: string;
  time: string;
  unread: boolean;
  service: string;
}

// Placeholder messages — will be replaced with real data
const SAMPLE_MESSAGES: Message[] = [
  { id: '1', customerName: 'Ahmad Khan', lastMessage: 'Kab aa sakte hain AC dekhne?', time: '2 min ago', unread: true, service: 'AC Repair' },
  { id: '2', customerName: 'Sara Malik', lastMessage: 'Thank you, great work!', time: '1 hour ago', unread: false, service: 'Plumbing' },
  { id: '3', customerName: 'Bilal Ahmed', lastMessage: 'Can you come tomorrow at 3 PM?', time: 'Yesterday', unread: true, service: 'Electrician' },
  { id: '4', customerName: 'Fatima Noor', lastMessage: 'Please share your rate for painting.', time: '2 days ago', unread: false, service: 'Painting' },
];

export default function ProviderMessagesScreen() {
  const router = useRouter();
  const [messages] = useState<Message[]>(SAMPLE_MESSAGES);
  const unreadCount = messages.filter(m => m.unread).length;

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Messages"
          subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 ? (
          <View style={s.emptyWrap}>
            <View style={s.emptyIcon}>
              <Feather name="message-circle" size={32} color={colors.accent} />
            </View>
            <Text style={s.emptyTitle}>No messages yet</Text>
            <Text style={s.emptySub}>Messages from customers will appear here.</Text>
          </View>
        ) : (
          <View style={[s.messagesCard, shadows.sm]}>
            {messages.map((msg, idx) => (
              <Pressable
                key={msg.id}
                style={[
                  s.msgRow,
                  idx < messages.length - 1 && s.msgDivider,
                  msg.unread && s.msgUnread,
                ]}
                onPress={() => {
                  /* Navigate to chat */
                }}
              >
                <View style={[s.msgAvatar, msg.unread && s.msgAvatarUnread]}>
                  <Text style={s.msgAvatarText}>
                    {msg.customerName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={s.msgContent}>
                  <View style={s.msgTopRow}>
                    <Text style={[s.msgName, msg.unread && s.msgNameUnread]}>
                      {msg.customerName}
                    </Text>
                    <Text style={s.msgTime}>{msg.time}</Text>
                  </View>
                  <Text style={s.msgService}>{msg.service}</Text>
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
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.divider },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  logoRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5 },
  headerSub: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.textTertiary },
  bellBtn: { position: 'relative', width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  bellBadge: { position: 'absolute', top: 8, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30' },

  /* Scroll */
  scroll: { paddingTop: spacing.md, paddingHorizontal: spacing.md },

  /* Empty */
  emptyWrap: { alignItems: 'center', paddingVertical: spacing.xxl * 2 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  emptyTitle: { fontSize: typography.sizes.lg, fontWeight: '800', color: colors.textPrimary, marginBottom: spacing.xs },
  emptySub: { fontSize: typography.sizes.sm, color: colors.textSecondary, fontWeight: '500' },

  /* Messages */
  messagesCard: { backgroundColor: colors.surface, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  msgRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, paddingVertical: 14, paddingHorizontal: spacing.md, minHeight: 76 },
  msgDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  msgUnread: { backgroundColor: colors.accentLight + '40' },
  msgAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, flexShrink: 0 },
  msgAvatarUnread: { backgroundColor: colors.accent, borderColor: colors.accent },
  msgAvatarText: { fontSize: 18, fontWeight: '800', color: colors.primary },
  msgContent: { flex: 1 },
  msgTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 1 },
  msgName: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textPrimary },
  msgNameUnread: { fontWeight: '800' },
  msgTime: { fontSize: typography.sizes.xxs, fontWeight: '500', color: colors.textTertiary },
  msgService: { fontSize: typography.sizes.xxs, fontWeight: '600', color: colors.accent, marginBottom: 2 },
  msgPreview: { fontSize: typography.sizes.xs, fontWeight: '500', color: colors.textTertiary },
  msgPreviewUnread: { color: colors.textSecondary, fontWeight: '600' },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent, shadowColor: colors.accent, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 4 },
});
