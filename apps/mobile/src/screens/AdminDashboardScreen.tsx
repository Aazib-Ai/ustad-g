/**
 * AdminDashboardScreen — Admin panel
 * Shows all users with block/unblock functionality.
 * Real-time updates via Supabase subscriptions.
 * Basic profile editing for the admin's own account.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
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

interface UserRow {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  role: string;
  city?: string;
  area?: string;
  avatar_url?: string;
  is_blocked: boolean;
  created_at: string;
}

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { profile, user, signOut, updateProfile } = useAuthStore();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'customer' | 'provider' | 'blocked'>('all');
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);

  // ── Load all users ──
  const loadUsers = useCallback(async () => {
    try {
      // Fetch all users with their auth email
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[Admin] Load users error:', error);
        return;
      }

      if (data) {
        // Get emails from auth for each user
        const usersWithEmail = data.map((u: any) => ({
          ...u,
          is_blocked: u.is_blocked || false,
        }));
        setUsers(usersWithEmail);
      }
    } catch (e) {
      console.warn('[Admin] Error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();

    // Real-time subscription for profile changes
    const channel = supabase
      .channel('admin-profiles')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'profiles',
      }, (payload: any) => {
        console.log('[Admin] Real-time update:', payload.eventType);
        loadUsers(); // Reload on any change
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [loadUsers]);

  // ── Filter users ──
  useEffect(() => {
    let filtered = users.filter(u => u.id !== user?.id); // Exclude self

    if (filterRole === 'blocked') {
      filtered = filtered.filter(u => u.is_blocked);
    } else if (filterRole !== 'all') {
      filtered = filtered.filter(u => u.role === filterRole);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(u =>
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.phone || '').includes(q) ||
        (u.city || '').toLowerCase().includes(q) ||
        (u.area || '').toLowerCase().includes(q)
      );
    }

    setFilteredUsers(filtered);
  }, [users, search, filterRole, user?.id]);

  // ── Block / Unblock ──
  const toggleBlock = async (targetUser: UserRow) => {
    const action = targetUser.is_blocked ? 'Unblock' : 'Block';
    Alert.alert(
      `${action} User`,
      `Are you sure you want to ${action.toLowerCase()} ${targetUser.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action,
          style: targetUser.is_blocked ? 'default' : 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('profiles')
              .update({ is_blocked: !targetUser.is_blocked })
              .eq('id', targetUser.id);

            if (error) {
              Alert.alert('Error', `Failed to ${action.toLowerCase()} user: ${error.message}`);
            } else {
              // Update local state immediately
              setUsers(prev =>
                prev.map(u =>
                  u.id === targetUser.id
                    ? { ...u, is_blocked: !targetUser.is_blocked }
                    : u
                )
              );
              setShowUserModal(false);
            }
          },
        },
      ]
    );
  };

  // ── Logout ──
  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(tabs)/home');
        },
      },
    ]);
  };

  // ── Stats ──
  const totalUsers = users.filter(u => u.id !== user?.id).length;
  const totalCustomers = users.filter(u => u.role === 'customer' && u.id !== user?.id).length;
  const totalProviders = users.filter(u => u.role === 'provider' && u.id !== user?.id).length;
  const totalBlocked = users.filter(u => u.is_blocked && u.id !== user?.id).length;

  const renderUserCard = ({ item }: { item: UserRow }) => (
    <Pressable
      style={[s.userCard, shadows.sm, item.is_blocked && s.userCardBlocked]}
      onPress={() => { setSelectedUser(item); setShowUserModal(true); }}
    >
      <View style={s.userAvatar}>
        {item.avatar_url ? (
          <Image source={{ uri: item.avatar_url }} style={s.userAvatarImage} />
        ) : (
          <Text style={s.userAvatarText}>
            {(item.full_name || '?').charAt(0).toUpperCase()}
          </Text>
        )}
      </View>
      <View style={s.userInfo}>
        <View style={s.userNameRow}>
          <Text style={s.userName} numberOfLines={1}>{item.full_name || 'Unknown'}</Text>
          {item.is_blocked && (
            <View style={s.blockedBadge}>
              <Text style={s.blockedBadgeText}>BLOCKED</Text>
            </View>
          )}
        </View>
        <Text style={s.userMeta} numberOfLines={1}>
          {item.phone || 'No phone'} • {item.city || 'No city'}
        </Text>
        <View style={s.userRoleBadge}>
          <Feather
            name={item.role === 'provider' ? 'briefcase' : 'user'}
            size={10}
            color={item.role === 'provider' ? colors.accentDeep : colors.textTertiary}
          />
          <Text style={[s.userRoleText, item.role === 'provider' && { color: colors.accentDeep }]}>
            {item.role === 'provider' ? 'Provider' : 'Customer'}
          </Text>
        </View>
      </View>
      <Feather name="chevron-right" size={16} color={colors.textTertiary} />
    </Pressable>
  );

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ HEADER ══ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Admin Panel"
          subtitle="Manage users & settings"
          rightElement={
            <Pressable style={s.logoutBtn} onPress={handleLogout}>
              <Feather name="log-out" size={18} color={colors.error} />
            </Pressable>
          }
        />
      </SafeAreaView>

      {/* ══ STATS ROW ══ */}
      <View style={s.statsRow}>
        <Pressable
          style={[s.statCard, shadows.sm, filterRole === 'all' && s.statCardActive]}
          onPress={() => setFilterRole('all')}
        >
          <Text style={[s.statValue, filterRole === 'all' && s.statValueActive]}>{totalUsers}</Text>
          <Text style={[s.statLabel, filterRole === 'all' && s.statLabelActive]}>All Users</Text>
        </Pressable>
        <Pressable
          style={[s.statCard, shadows.sm, filterRole === 'customer' && s.statCardActive]}
          onPress={() => setFilterRole('customer')}
        >
          <Text style={[s.statValue, filterRole === 'customer' && s.statValueActive]}>{totalCustomers}</Text>
          <Text style={[s.statLabel, filterRole === 'customer' && s.statLabelActive]}>Customers</Text>
        </Pressable>
        <Pressable
          style={[s.statCard, shadows.sm, filterRole === 'provider' && s.statCardActive]}
          onPress={() => setFilterRole('provider')}
        >
          <Text style={[s.statValue, filterRole === 'provider' && s.statValueActive]}>{totalProviders}</Text>
          <Text style={[s.statLabel, filterRole === 'provider' && s.statLabelActive]}>Providers</Text>
        </Pressable>
        <Pressable
          style={[s.statCard, shadows.sm, filterRole === 'blocked' && s.statCardActive]}
          onPress={() => setFilterRole('blocked')}
        >
          <Text style={[s.statValue, filterRole === 'blocked' && s.statValueActive]}>{totalBlocked}</Text>
          <Text style={[s.statLabel, filterRole === 'blocked' && s.statLabelActive]}>Blocked</Text>
        </Pressable>
      </View>

      {/* ══ SEARCH ══ */}
      <View style={s.searchContainer}>
        <View style={[s.searchBox, shadows.sm]}>
          <Feather name="search" size={16} color={colors.textTertiary} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, phone, city..."
            placeholderTextColor={colors.placeholder}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Feather name="x" size={16} color={colors.textTertiary} />
            </Pressable>
          )}
        </View>
      </View>

      {/* ══ USER LIST ══ */}
      {loading ? (
        <View style={s.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={s.loadingText}>Loading users...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderUserCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.md, paddingBottom: LIST_BOTTOM_PADDING }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadUsers(); }}
              colors={[colors.accent]}
            />
          }
          ListEmptyComponent={
            <View style={s.emptyState}>
              <Feather name="users" size={40} color={colors.textTertiary} />
              <Text style={s.emptyTitle}>No Users Found</Text>
              <Text style={s.emptySub}>
                {search ? 'Try a different search term' : 'No users match the current filter'}
              </Text>
            </View>
          }
        />
      )}

      {/* ══ USER DETAIL MODAL ══ */}
      <Modal
        visible={showUserModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowUserModal(false)}
      >
        <View style={modal.overlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setShowUserModal(false)} />
          {selectedUser && (
            <View style={modal.sheet}>
              <View style={modal.handle} />

              {/* User header */}
              <View style={modal.userHeader}>
                <View style={modal.userAvatar}>
                  {selectedUser.avatar_url ? (
                    <Image source={{ uri: selectedUser.avatar_url }} style={modal.userAvatarImage} />
                  ) : (
                    <Text style={modal.userAvatarText}>
                      {(selectedUser.full_name || '?').charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={modal.userName}>{selectedUser.full_name}</Text>
                  <Text style={modal.userRole}>
                    {selectedUser.role === 'provider' ? '🔧 Service Provider' : '👤 Customer'}
                  </Text>
                </View>
                {selectedUser.is_blocked && (
                  <View style={s.blockedBadge}>
                    <Text style={s.blockedBadgeText}>BLOCKED</Text>
                  </View>
                )}
              </View>

              {/* Details */}
              <View style={modal.detailsCard}>
                <View style={modal.detailRow}>
                  <Feather name="phone" size={14} color={colors.textTertiary} />
                  <Text style={modal.detailText}>{selectedUser.phone || 'Not provided'}</Text>
                </View>
                <View style={modal.detailRow}>
                  <Feather name="map-pin" size={14} color={colors.textTertiary} />
                  <Text style={modal.detailText}>
                    {[selectedUser.area, selectedUser.city].filter(Boolean).join(', ') || 'Not set'}
                  </Text>
                </View>
                <View style={modal.detailRow}>
                  <Feather name="calendar" size={14} color={colors.textTertiary} />
                  <Text style={modal.detailText}>
                    Joined {new Date(selectedUser.created_at).toLocaleDateString()}
                  </Text>
                </View>
              </View>

              {/* Actions */}
              <View style={modal.actions}>
                <Pressable
                  style={[modal.actionBtn, selectedUser.is_blocked ? modal.actionBtnUnblock : modal.actionBtnBlock]}
                  onPress={() => toggleBlock(selectedUser)}
                >
                  <Feather
                    name={selectedUser.is_blocked ? 'unlock' : 'slash'}
                    size={16}
                    color={selectedUser.is_blocked ? '#FFFFFF' : '#FFFFFF'}
                  />
                  <Text style={modal.actionBtnText}>
                    {selectedUser.is_blocked ? 'Unblock User' : 'Block User'}
                  </Text>
                </Pressable>
                <Pressable
                  style={modal.closeBtn}
                  onPress={() => setShowUserModal(false)}
                >
                  <Text style={modal.closeBtnText}>Close</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  headerSafe: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.divider },
  logoutBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#FECACA',
  },

  /* Stats */
  statsRow: {
    flexDirection: 'row', gap: 8,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
  },
  statCard: {
    flex: 1, backgroundColor: colors.surface,
    borderRadius: radii.card, borderWidth: 1, borderColor: colors.border,
    paddingVertical: 12, alignItems: 'center',
  },
  statCardActive: {
    backgroundColor: colors.primary, borderColor: colors.primary,
  },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.textPrimary },
  statValueActive: { color: '#FFFFFF' },
  statLabel: { fontSize: 10, fontWeight: '600', color: colors.textTertiary, textTransform: 'uppercase', marginTop: 2 },
  statLabelActive: { color: 'rgba(255,255,255,0.7)' },

  /* Search */
  searchContainer: { paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  searchInput: { flex: 1, fontSize: typography.sizes.sm, fontWeight: '500', color: colors.textPrimary, padding: 0 },

  /* User cards */
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    padding: 14, marginBottom: 8,
  },
  userCardBlocked: { borderColor: '#FECACA', backgroundColor: '#FFF5F5' },
  userAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  userAvatarImage: { width: 48, height: 48, borderRadius: 24 },
  userAvatarText: { fontSize: 18, fontWeight: '800', color: colors.primary },
  userInfo: { flex: 1 },
  userNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  userName: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  userMeta: { fontSize: typography.sizes.xxs, fontWeight: '500', color: colors.textTertiary, marginTop: 2 },
  userRoleBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4,
    backgroundColor: colors.background, paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: radii.chip, alignSelf: 'flex-start',
    borderWidth: 1, borderColor: colors.border,
  },
  userRoleText: { fontSize: 10, fontWeight: '600', color: colors.textTertiary },
  blockedBadge: {
    backgroundColor: '#FEE2E2', paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: radii.chip, borderWidth: 1, borderColor: '#FECACA',
  },
  blockedBadgeText: { fontSize: 9, fontWeight: '800', color: '#DC2626', letterSpacing: 0.5 },

  /* Loading / Empty */
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontSize: typography.sizes.sm, fontWeight: '500', color: colors.textTertiary },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  emptySub: { fontSize: 13, fontWeight: '500', color: colors.textSecondary, textAlign: 'center' },
});

const modal = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.modal, borderTopRightRadius: radii.modal,
    padding: spacing.lg, maxHeight: '70%',
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border, alignSelf: 'center', marginBottom: spacing.md,
  },
  userHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: spacing.lg },
  userAvatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  userAvatarImage: { width: 56, height: 56, borderRadius: 28 },
  userAvatarText: { fontSize: 22, fontWeight: '800', color: colors.primary },
  userName: { fontSize: typography.sizes.lg, fontWeight: '800', color: colors.textPrimary },
  userRole: { fontSize: typography.sizes.xs, fontWeight: '500', color: colors.textSecondary, marginTop: 2 },
  detailsCard: {
    backgroundColor: colors.background, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    padding: 14, gap: 12, marginBottom: spacing.lg,
  },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailText: { fontSize: typography.sizes.sm, fontWeight: '500', color: colors.textPrimary },
  actions: { gap: 10 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 16, borderRadius: radii.button,
  },
  actionBtnBlock: { backgroundColor: '#DC2626' },
  actionBtnUnblock: { backgroundColor: '#16A34A' },
  actionBtnText: { fontSize: typography.sizes.md, fontWeight: '800', color: '#FFFFFF' },
  closeBtn: {
    alignItems: 'center', paddingVertical: 14,
    borderRadius: radii.button, backgroundColor: colors.background,
    borderWidth: 1, borderColor: colors.border,
  },
  closeBtnText: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textSecondary },
});
