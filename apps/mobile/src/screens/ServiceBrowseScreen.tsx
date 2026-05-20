/**
 * ServiceBrowseScreen — Service category chips row + Filter side drawer
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator, FlatList, Modal, Platform, Pressable,
  ScrollView, StatusBar, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LogoImage from '../components/ui/LogoImage';
import LockedHeader from '../components/ui/LockedHeader';
import { ProviderCard } from '../components/features';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { colors, radii, shadows, spacing, typography, LIST_BOTTOM_PADDING } from '../theme';
import type { Provider } from '../../../../packages/shared/types';

// ─── Constants & Maps ────────────────────────────────────────────────
const CATEGORY_MAP: Record<string, { label: string; icon: string }> = {
  'ac-technician': { label: 'AC Repair', icon: 'wind' },
  'electrician': { label: 'Electric', icon: 'zap' },
  'plumber': { label: 'Plumber', icon: 'droplet' },
  'painter': { label: 'Painter', icon: 'edit-3' },
  'carpenter': { label: 'Carpenter', icon: 'tool' },
  'cleaner': { label: 'Cleaning', icon: 'trash-2' },
  'mechanic': { label: 'Mechanic', icon: 'settings' },
  'tutor': { label: 'Tutor', icon: 'book' },
  'beautician': { label: 'Beautician', icon: 'scissors' },
  'gardener': { label: 'Gardener', icon: 'sun' },
  'security-guard': { label: 'Security', icon: 'shield' },
  'driver': { label: 'Driver', icon: 'truck' },
};

const SERVICE_CHIPS_FALLBACK = [
  { slug: 'all',           label: 'All',         icon: 'grid'     as const },
  { slug: 'ac-technician', label: 'AC Repair',   icon: 'wind'     as const },
  { slug: 'electrician',   label: 'Electric',    icon: 'zap'      as const },
  { slug: 'plumber',       label: 'Plumber',     icon: 'droplet'  as const },
  { slug: 'painter',       label: 'Painter',     icon: 'edit-3'   as const },
  { slug: 'carpenter',     label: 'Carpenter',   icon: 'tool'     as const },
  { slug: 'cleaner',       label: 'Cleaning',    icon: 'trash-2'  as const },
  { slug: 'mechanic',      label: 'Mechanic',    icon: 'settings' as const },
];



type SortKey = 'trust_score' | 'rating' | 'price_asc' | 'price_desc';

// ─── Main Screen ─────────────────────────────────────────────────────
export default function ServiceBrowseScreen() {
  const router = useRouter();
  const { profile, session } = useAuthStore();
  const isGuest = !session;

  const params = useLocalSearchParams<{ slug?: string; label?: string }>();
  const isTab = !params.slug;

  const [categories, setCategories] = useState<{ slug: string; label: string; icon: any }[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [filtered, setFiltered] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);

  // Inline filters
  const [searchText, setSearchText] = useState('');
  const [activeSlug, setActiveSlug] = useState<string>(params.slug || 'all');

  // Side drawer filters
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey | null>(null);   // null = no sort applied
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Dynamic provider areas from DB (replaces hardcoded LAHORE_AREAS)
  const [providerAreas, setProviderAreas] = useState<string[]>([]);
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const { data } = await supabase
          .from('providers')
          .select('area')
          .not('area', 'is', null)
          .not('user_id', 'is', null);
        if (data) {
          // Get unique areas, sorted alphabetically
          const unique = [...new Set(data.map((p: any) => p.area).filter(Boolean))] as string[];
          setProviderAreas(unique.sort());
        }
      } catch (e) {
        console.warn('[ServiceBrowse] Area fetch failed:', e);
      }
    };
    fetchAreas();
  }, []);

  // Only drawer filters count (chips are inline, not drawer filters)
  const drawerFilterCount = [
    selectedArea, onlyVerified, onlyAvailable, sortKey !== null,
  ].filter(Boolean).length;

  const hasDrawerFilters = drawerFilterCount > 0;

  // ── Fetch Categories ──────────────────────────────────────────────
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data, error } = await supabase
          .from('service_categories')
          .select('slug, name')
          .eq('is_active', true);

        if (data && data.length > 0) {
          const mapped = data.map((cat: any) => {
            const mappedInfo = CATEGORY_MAP[cat.slug];
            return {
              slug: cat.slug,
              label: mappedInfo?.label || cat.name,
              icon: (mappedInfo?.icon || 'grid') as any,
            };
          });
          setCategories([{ slug: 'all', label: 'All', icon: 'grid' as any }, ...mapped]);
        } else {
          setCategories(SERVICE_CHIPS_FALLBACK);
        }
      } catch (e) {
        console.warn('[ServiceBrowse] Error loading categories:', e);
        setCategories(SERVICE_CHIPS_FALLBACK);
      }
    };
    fetchCategories();
  }, []);

  // ── Fetch Providers ───────────────────────────────────────────────
  useEffect(() => {
    if (isGuest) { setLoading(false); return; }
    const fetch = async () => {
      setLoading(true);
      try {
        let q = supabase
          .from('providers')
          .select('*, service_categories!inner(name, slug, icon)')
          .not('user_id', 'is', null) // Only show registered providers
          .eq('status', 'available')
          .order('trust_score', { ascending: false });
        if (activeSlug && activeSlug !== 'all') {
          q = q.eq('service_categories.slug', activeSlug);
        }
        const { data } = await q;
        if (data) setProviders(data as Provider[]);
      } catch (e) {
        console.warn('[ServiceBrowse]', e);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [activeSlug, isGuest]);

  // ── Apply filters ─────────────────────────────────────────────────
  useEffect(() => {
    let r = [...providers];
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      r = r.filter(p =>
        p.business_name.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        (p as any).service_categories?.name?.toLowerCase().includes(q)
      );
    }
    if (selectedArea) r = r.filter(p => p.area.toLowerCase().includes(selectedArea.toLowerCase()));
    if (onlyAvailable) r = r.filter(p => p.status === 'available');
    if (onlyVerified)  r = r.filter(p => p.verified);
    switch (sortKey) {
      case 'rating':     r = [...r].sort((a, b) => b.rating - a.rating); break;
      case 'price_asc':  r = [...r].sort((a, b) => (a.price_min||0) - (b.price_min||0)); break;
      case 'price_desc': r = [...r].sort((a, b) => (b.price_min||0) - (a.price_min||0)); break;
      case 'trust_score':
      default:           r = [...r].sort((a, b) => b.trust_score - a.trust_score);
    }
    setFiltered(r);
  }, [providers, searchText, selectedArea, onlyAvailable, onlyVerified, sortKey]);

  const clearAll = useCallback(() => {
    setSearchText('');
    setSelectedArea(null);
    setSortKey(null);
    setOnlyVerified(false);
    setOnlyAvailable(false);
    setActiveSlug('all');
  }, []);

  const headerLabel = categories.find(s => s.slug === activeSlug)?.label || params.label || 'All Services';

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Top Block: header + search + chips (all locked together) ── */}
      <SafeAreaView style={styles.headerSafe} edges={['top']}>
        {/* Header row */}
        <LockedHeader
          title={isTab ? 'Services' : headerLabel}
          subtitle={loading ? 'Loading...' : `${filtered.length} ${isTab ? 'found' : `provider${filtered.length !== 1 ? 's' : ''} found`}`}
          showBack={!isTab}
          onBack={() => router.back()}
        />

        {/* Search bar */}
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Feather name="search" size={16} color={colors.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search providers, areas..."
              placeholderTextColor={colors.textTertiary}
              value={searchText}
              onChangeText={setSearchText}
              returnKeyType="search"
            />
            {searchText.length > 0 && (
              <Pressable onPress={() => setSearchText('')}>
                <Feather name="x-circle" size={16} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>
          <Pressable
            style={[styles.filterBtn, hasDrawerFilters && styles.filterBtnActive]}
            onPress={() => setDrawerOpen(true)}
          >
            <Feather name="sliders" size={18} color={hasDrawerFilters ? '#fff' : colors.textPrimary} />
            {hasDrawerFilters && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{drawerFilterCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        {/* Category chips */}
        <ScrollView
          horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
          style={styles.chipsScroll}
        >
          {categories.map(chip => {
            const active = activeSlug === chip.slug;
            const bg     = active ? colors.primary : '#FFFFFF';
            const border = active ? colors.primary : colors.border;
            const fg     = active ? '#FFFFFF'      : colors.textSecondary;
            return (
              <Pressable
                key={chip.slug}
                style={[styles.chip, { backgroundColor: bg, borderColor: border }]}
                onPress={() => setActiveSlug(chip.slug)}
              >
                <Feather name={chip.icon} size={13} color={fg} />
                <Text style={[styles.chipText, { color: fg }]}>{chip.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </SafeAreaView>

      {/* ── Content area — flex:1 below the locked top block ──────── */}
      <View style={styles.contentArea}>
        {isGuest ? (
          /* ── Guest sign-in prompt ── */
          <View style={{
            alignItems: 'center',
            paddingHorizontal: 32,
            paddingTop: spacing.xxl,
          }}>
            <View style={{
              width: 64, height: 64, borderRadius: 32,
              backgroundColor: colors.accentLight,
              alignItems: 'center', justifyContent: 'center',
              marginBottom: 16, borderWidth: 1.5, borderColor: colors.accentSoft,
            }}>
              <Feather name="search" size={28} color={colors.accent} />
            </View>
            <Text style={{
              fontSize: 18, fontWeight: '800', color: colors.textPrimary,
              marginBottom: 8, textAlign: 'center',
            }}>Sign in to browse providers</Text>
            <Text style={{
              fontSize: 13, fontWeight: '500', color: colors.textSecondary,
              textAlign: 'center', lineHeight: 19, marginBottom: 24,
            }}>Create an account or sign in to view service providers, compare ratings, and book appointments.</Text>
            <Pressable
              style={{
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                gap: 8, backgroundColor: colors.primary, borderRadius: 999,
                paddingVertical: 14, width: '80%', marginBottom: 10,
                shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15, shadowRadius: 6, elevation: 4,
              }}
              onPress={() => router.push('/(auth)/login')}
            >
              <Feather name="log-in" size={15} color="#FFFFFF" />
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>Sign In</Text>
            </Pressable>
            <Pressable
              style={{
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: colors.surface, borderRadius: 999,
                paddingVertical: 14, width: '80%',
                borderWidth: 1.5, borderColor: colors.border,
              }}
              onPress={() => router.push('/(auth)/register')}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>Create Account</Text>
            </Pressable>
          </View>
        ) : loading ? (
          <View style={styles.topState}>
            <ActivityIndicator size="large" color={colors.accent} />
            <Text style={styles.centerStateText}>Finding providers...</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.topState}>
            <Feather name="inbox" size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>No providers found</Text>
            <Text style={styles.emptySub}>Try a different filter or clear your search.</Text>
            <Pressable style={styles.clearAllBtn} onPress={clearAll}>
              <Text style={styles.clearAllBtnText}>Clear Filters</Text>
            </Pressable>
          </View>
        ) : (

        <FlatList
          data={filtered}
          keyExtractor={p => p.id}
          contentContainerStyle={[styles.list, { paddingBottom: LIST_BOTTOM_PADDING + (Platform.OS === 'android' ? 16 : 0) }]}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
          renderItem={({ item: p }) => (
            <ProviderCard
              businessName={p.business_name}
              categoryName={(p as any).service_categories?.name || headerLabel}
              rating={Number(p.rating)}
              completedJobs={p.completed_jobs}
              distance={p.area}
              area={p.area}
              verified={p.verified}
              trustScore={p.trust_score}
              profileImageUrl={p.profile_image_url}
              onTimeRate={p.trust_score > 90 ? 98 : 92}
              cancellationRate={p.trust_score > 90 ? 1 : 4}
              onPress={() => router.push({ pathname: '/provider-detail', params: { providerId: p.id } })}
            />
          )}
        />
        )}
      </View>

      {/* ── Filter Drawer Modal ──────────────────────────────── */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerOverlay}>
          <Pressable style={styles.drawerDismiss} onPress={() => setDrawerOpen(false)} />
          <View style={styles.drawer}>
            {/* Drawer header */}
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>Filters</Text>
              <Pressable style={styles.drawerClose} onPress={() => setDrawerOpen(false)}>
                <Feather name="x" size={20} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawerBody}>

              {/* ── Location ── */}
              <Text style={styles.drawerSection}>
                <Feather name="map-pin" size={14} color={colors.accent} />  Location
              </Text>
              {profile?.area && (
                <Pressable
                  style={[styles.areaChip, styles.nearbyChip, selectedArea === profile.area && styles.areaChipActive]}
                  onPress={() => setSelectedArea(selectedArea === profile.area ? null : profile.area!)}
                >
                  <Feather name="navigation" size={13} color={selectedArea === profile.area ? '#fff' : colors.accent} />
                  <Text style={[styles.areaChipText, selectedArea === profile.area && styles.areaChipTextActive]}>
                    Near me ({profile.area})
                  </Text>
                </Pressable>
              )}
              <View style={styles.areaGrid}>
                {providerAreas.map(area => {
                  const active = selectedArea === area;
                  return (
                    <Pressable
                      key={area}
                      style={[styles.areaChip, active && styles.areaChipActive]}
                      onPress={() => setSelectedArea(active ? null : area)}
                    >
                      <Text style={[styles.areaChipText, active && styles.areaChipTextActive]}>{area}</Text>
                    </Pressable>
                  );
                })}
                {providerAreas.length === 0 && (
                  <Text style={{ fontSize: 12, color: colors.textTertiary, fontStyle: 'italic' }}>Loading areas...</Text>
                )}
              </View>

              {/* ── Sort by ── */}
              <Text style={[styles.drawerSection, { marginTop: spacing.lg }]}>
                <Feather name="bar-chart-2" size={14} color={colors.accent} />  Sort By
              </Text>
              {([
                { key: 'trust_score', label: 'Trust Score',        icon: 'shield'        as const },
                { key: 'rating',      label: 'Rating',             icon: 'star'          as const },
                { key: 'price_asc',   label: 'Price: Low → High',  icon: 'trending-up'   as const },
                { key: 'price_desc',  label: 'Price: High → Low',  icon: 'trending-down' as const },
              ] as { key: SortKey; label: string; icon: any }[]).map(opt => (
                <Pressable
                  key={opt.key}
                  style={[styles.sortRow, sortKey === opt.key && styles.sortRowActive]}
                  onPress={() => setSortKey(sortKey === opt.key ? null : opt.key)}
                >
                  <Feather name={opt.icon} size={16} color={sortKey === opt.key ? colors.accent : colors.textSecondary} />
                  <Text style={[styles.sortLabel, sortKey === opt.key && styles.sortLabelActive]}>{opt.label}</Text>
                  {sortKey === opt.key && <Feather name="check" size={16} color={colors.accent} style={styles.sortCheck} />}
                </Pressable>
              ))}

              {/* ── Quick toggles ── */}
              <Text style={[styles.drawerSection, { marginTop: spacing.lg }]}>
                <Feather name="filter" size={14} color={colors.accent} />  Quick Filters
              </Text>
              <Pressable
                style={[styles.toggleRow, onlyAvailable && styles.toggleRowActive]}
                onPress={() => setOnlyAvailable(v => !v)}
              >
                <Feather name="clock" size={16} color={onlyAvailable ? colors.accent : colors.textSecondary} />
                <Text style={[styles.toggleLabel, onlyAvailable && styles.toggleLabelActive]}>Available Now</Text>
                <View style={[styles.toggle, onlyAvailable && styles.toggleOn]}>
                  {onlyAvailable && <View style={styles.toggleDot} />}
                </View>
              </Pressable>
              <Pressable
                style={[styles.toggleRow, onlyVerified && styles.toggleRowActive]}
                onPress={() => setOnlyVerified(v => !v)}
              >
                <Feather name="check-circle" size={16} color={onlyVerified ? colors.accent : colors.textSecondary} />
                <Text style={[styles.toggleLabel, onlyVerified && styles.toggleLabelActive]}>Verified Only</Text>
                <View style={[styles.toggle, onlyVerified && styles.toggleOn]}>
                  {onlyVerified && <View style={styles.toggleDot} />}
                </View>
              </Pressable>
            </ScrollView>

            <View style={styles.drawerFooter}>
              <Pressable style={styles.applyBtn} onPress={() => setDrawerOpen(false)}>
                <Feather name="check" size={16} color={colors.primary} />
                <Text style={styles.applyBtnText}>Apply Filters</Text>
                {drawerFilterCount > 0 && (
                  <View style={styles.applyBadge}>
                    <Text style={styles.applyBadgeText}>{drawerFilterCount}</Text>
                  </View>
                )}
              </Pressable>
              <Pressable style={styles.resetBtn} onPress={clearAll}>
                <Text style={styles.resetBtnText}>Reset All</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.divider, paddingBottom: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  logoRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.5 },
  tabSub: { fontSize: typography.sizes.xs, color: colors.textTertiary, fontWeight: '500', paddingHorizontal: spacing.ml, paddingBottom: spacing.sm },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.3 },
  headerSub: { fontSize: typography.sizes.xs, color: colors.textTertiary, fontWeight: '500', marginTop: 1 },
  clearBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radii.chip, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  clearBtnText: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.textSecondary },
  countText: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.textTertiary },
  bellBtn: {
    position: 'relative', width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  bellBadge: {
    position: 'absolute', top: 8, right: 10,
    width: 8, height: 8, borderRadius: 4, backgroundColor: '#FF3B30',
  },

  /* Search row */
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.md, marginBottom: spacing.xs },
  searchWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.background, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, minHeight: 48 },
  searchInput: { flex: 1, fontSize: typography.sizes.sm, color: colors.textPrimary, fontWeight: '500', paddingVertical: 12 },
  filterBtn: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  filterBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterBadge: { position: 'absolute', top: 6, right: 6, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  filterBadgeText: { fontSize: 9, fontWeight: '800', color: colors.primary },

  /* Category chips */
  chipsScroll: { height: 50 },
  chipsRow: { flexDirection: 'row', paddingHorizontal: spacing.md, gap: spacing.xs, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radii.chip, borderWidth: 1, borderColor: colors.border },
  chipText: { fontSize: typography.sizes.xs, fontWeight: '600' },

  /* Content area — wraps loading/empty/list, always below chips */
  contentArea: { flex: 1 },

  /* Top-aligned state (loading / empty) — chips never move */
  topState: { paddingTop: spacing.xxl, alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },

  /* Right header group: clear btn + count */
  rightGroup: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

  /* List */
  list: { paddingHorizontal: spacing.md, paddingTop: spacing.md },

  /* States */
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl, gap: spacing.sm },
  centerStateText: { fontSize: typography.sizes.sm, color: colors.textTertiary, marginTop: spacing.sm },
  emptyTitle: { fontSize: typography.sizes.lg, fontWeight: '700', color: colors.textPrimary, marginTop: spacing.sm },
  emptySub: { fontSize: typography.sizes.sm, color: colors.textTertiary, textAlign: 'center', lineHeight: 20 },
  clearAllBtn: { marginTop: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: 12, borderRadius: radii.button, backgroundColor: colors.primary },
  clearAllBtnText: { fontSize: typography.sizes.sm, fontWeight: '700', color: '#fff' },

  /* Drawer */
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  drawerDismiss: { flex: 1 },
  drawer: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '85%' },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.divider },
  drawerTitle: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
  drawerClose: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  drawerBody: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl },
  drawerSection: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },

  /* Area chips in drawer */
  nearbyChip: { borderColor: colors.accent, backgroundColor: colors.accentLight, marginBottom: spacing.sm },
  areaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  areaChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radii.chip, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  areaChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  areaChipText: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.textSecondary },
  areaChipTextActive: { color: '#fff' },

  /* Sort rows */
  sortRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12, paddingHorizontal: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, marginBottom: spacing.xs },
  sortRowActive: { borderColor: colors.accent, backgroundColor: colors.accentLight },
  sortLabel: { flex: 1, fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textSecondary },
  sortLabelActive: { color: colors.textPrimary },
  sortCheck: { marginLeft: 'auto' },

  /* Toggle rows */
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 12, paddingHorizontal: spacing.md, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, marginBottom: spacing.xs },
  toggleRowActive: { borderColor: colors.accent, backgroundColor: colors.accentLight },
  toggleLabel: { flex: 1, fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textSecondary },
  toggleLabelActive: { color: colors.textPrimary },
  toggle: { width: 40, height: 22, borderRadius: 11, backgroundColor: colors.border, alignItems: 'flex-end', paddingHorizontal: 3, justifyContent: 'center' },
  toggleOn: { backgroundColor: colors.accent, alignItems: 'flex-end' },
  toggleDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#fff' },

  /* Drawer footer */
  drawerFooter: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.lg, borderTopWidth: 1, borderTopColor: colors.divider },
  applyBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: radii.button, paddingVertical: 14 },
  applyBtnText: { fontSize: typography.sizes.sm, fontWeight: '800', color: colors.primary },
  applyBadge: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  applyBadgeText: { fontSize: 10, fontWeight: '800', color: colors.accent },
  resetBtn: { paddingHorizontal: spacing.lg, paddingVertical: 14, borderRadius: radii.button, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  resetBtnText: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textSecondary },
});
