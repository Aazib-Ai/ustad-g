/**
 * NotificationsListScreen — Real-time notification inbox.
 * Shows all notifications for the current user (customer or provider).
 * Supports mark as read, delete, clear all, and real-time updates.
 */

import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import { useNotificationStore } from '../store/notificationStore';
import type { Notification, NotificationType } from '../services/notifications';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

// ─── Type config ──────────────────────────────────────────────────
const TYPE_CONFIG: Record<NotificationType, { icon: FeatherIconName; color: string; bg: string }> = {
  booking:  { icon: 'calendar',        color: '#F59E0B', bg: '#FEF3C7' },
  system:   { icon: 'info',            color: '#3B82F6', bg: '#DBEAFE' },
  promo:    { icon: 'gift',            color: '#8B5CF6', bg: '#EDE9FE' },
  chat:     { icon: 'message-circle',  color: '#10B981', bg: '#D1FAE5' },
  reminder: { icon: 'clock',           color: '#EF4444', bg: '#FEE2E2' },
};

// ─── Time formatting ──────────────────────────────────────────────
function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─── Notification Item ────────────────────────────────────────────
function NotificationItem({
  item,
  onPress,
  onDelete,
}: {
  item: Notification;
  onPress: () => void;
  onDelete: () => void;
}) {
  const cfg = TYPE_CONFIG[item.type] || TYPE_CONFIG.system;

  return (
    <Pressable
      style={({ pressed }) => [
        s.card,
        !item.is_read && s.cardUnread,
        pressed && s.cardPressed,
      ]}
      onPress={onPress}
      onLongPress={() => {
        Alert.alert('Delete', 'Remove this notification?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: onDelete },
        ]);
      }}
    >
      <View style={[s.iconWrap, { backgroundColor: cfg.bg }]}>
        <Feather name={cfg.icon} size={18} color={cfg.color} />
      </View>
      <View style={s.content}>
        <View style={s.titleRow}>
          <Text style={[s.cardTitle, !item.is_read && s.cardTitleUnread]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={s.timeText}>{timeAgo(item.created_at)}</Text>
        </View>
        <Text style={s.cardBody} numberOfLines={2}>{item.body}</Text>
        <View style={s.typeBadge}>
          <Text style={[s.typeText, { color: cfg.color }]}>{item.type}</Text>
        </View>
      </View>
      {!item.is_read && <View style={s.unreadDot} />}
    </Pressable>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────
export default function NotificationsListScreen() {
  const router = useRouter();
  const { session } = useAuthStore();
  const {
    notifications,
    unreadCount,
    isLoading,
    refresh,
    markAsRead,
    markAllAsRead,
    clearAll,
  } = useNotificationStore();

  // Refresh on mount
  useEffect(() => {
    if (session) refresh();
  }, [session]);

  const handleNotifPress = async (notif: Notification) => {
    // Mark as read
    if (!notif.is_read) {
      await markAsRead(notif.id);
    }

    // Navigate based on type
    if (notif.type === 'booking' && notif.data?.booking_id) {
      router.push({
        pathname: '/booking-detail',
        params: { bookingId: notif.data.booking_id },
      } as any);
    }
  };

  const handleClearAll = () => {
    Alert.alert('Clear All', 'Delete all notifications?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: () => clearAll() },
    ]);
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Notifications"
          subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
          showBack={true}
          showBell={false}
          rightElement={
            <View style={s.headerActions}>
              {unreadCount > 0 && (
                <Pressable style={s.headerBtn} onPress={() => markAllAsRead()}>
                  <Feather name="check-circle" size={16} color={colors.accent} />
                </Pressable>
              )}
              {notifications.length > 0 && (
                <Pressable style={s.headerBtn} onPress={handleClearAll}>
                  <Feather name="trash-2" size={16} color={colors.textTertiary} />
                </Pressable>
              )}
            </View>
          }
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      {isLoading ? (
        <View style={s.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={s.centerText}>Loading notifications…</Text>
        </View>
      ) : notifications.length === 0 ? (
        <View style={s.centerState}>
          <View style={s.emptyIcon}>
            <Feather name="bell-off" size={32} color={colors.accent} />
          </View>
          <Text style={s.emptyTitle}>No notifications</Text>
          <Text style={s.emptySub}>
            You'll be notified about bookings, messages, and updates here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[s.list, { paddingBottom: LIST_BOTTOM_PADDING }]}
          showsVerticalScrollIndicator={false}
          onRefresh={refresh}
          refreshing={isLoading}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.divider, marginHorizontal: spacing.md }} />}
          renderItem={({ item }) => (
            <NotificationItem
              item={item}
              onPress={() => handleNotifPress(item)}
              onDelete={() => useNotificationStore.getState().deleteNotification(item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 6,
  },
  headerBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },

  /* States */
  centerState: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: spacing.xl, gap: spacing.md,
  },
  centerText: {
    fontSize: typography.sizes.sm, color: colors.textTertiary, fontWeight: '500',
  },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.sm,
    borderWidth: 1.5, borderColor: colors.accentSoft,
  },
  emptyTitle: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, textAlign: 'center',
  },
  emptySub: {
    fontSize: typography.sizes.sm, fontWeight: '500',
    color: colors.textSecondary, textAlign: 'center', lineHeight: 20,
  },

  /* List */
  list: { paddingTop: spacing.xs },

  /* Card */
  card: {
    flexDirection: 'row', alignItems: 'center',
    gap: spacing.ms,
    paddingVertical: 14, paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  cardUnread: {
    backgroundColor: '#FFFDF5',
  },
  cardPressed: { opacity: 0.7 },
  iconWrap: {
    width: 42, height: 42, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  content: { flex: 1 },
  titleRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', gap: 8,
  },
  cardTitle: {
    fontSize: typography.sizes.sm, fontWeight: '600',
    color: colors.textPrimary, flex: 1,
  },
  cardTitleUnread: { fontWeight: '800' },
  timeText: {
    fontSize: 10, fontWeight: '500',
    color: colors.textTertiary,
  },
  cardBody: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textSecondary, marginTop: 2, lineHeight: 17,
  },
  typeBadge: {
    marginTop: 4, alignSelf: 'flex-start',
  },
  typeText: {
    fontSize: 9, fontWeight: '700',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  unreadDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: colors.accent,
    flexShrink: 0,
  },
});
