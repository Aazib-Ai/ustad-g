/**
 * HomeScreen — new_design.md §Screen 2
 *
 * Layout:
 *   ┌─────────────────────────────────────────┐
 *   │  YELLOW HEADER CARD (rounded bottom)    │
 *   │    Logo | Bell                          │
 *   │    "Hello, Name!" greeting              │
 *   │    Large request input + mic            │
 *   └─────────────────────────────────────────┘
 *   (cream background below)
 *   Quick action cards
 *   Trust promo card
 *   Popular categories grid
 *   Top rated providers
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { ProviderCard } from '../components/features';
import LogoImage from '../components/ui/LogoImage';
import AuthGateModal from '../components/ui/AuthGateModal';
import LockedHeader from '../components/ui/LockedHeader';
import LocationPickerModal from '../components/ui/LocationPickerModal';
import { useAuthStore } from '../store/authStore';
import { useNotificationStore } from '../store/notificationStore';
import { getTopProviders } from '../services/providers';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';
import type { Provider } from '../../../../packages/shared/types';
import { supabase } from '../lib/supabase';

// ─── Category grid map ───────────────────────────────────────────────
const CATEGORY_MAP: Record<string, { label: string; icon: string }> = {
  'ac-technician': { label: 'AC Repair', icon: 'wind' },
  'electrician': { label: 'Electrician', icon: 'zap' },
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

export default function HomeScreen() {
  const router = useRouter();
  const { profile, user, session, loadProfile, updateProfile } = useAuthStore();
  const isGuest = !session;

  const unreadCount = useNotificationStore((s) => s.unreadCount);

  // Reload profile from Supabase on mount to ensure fresh data
  useEffect(() => {
    if (user && (!profile || !profile.full_name)) {
      loadProfile();
    }
  }, [user?.id]);

  const rawName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'Guest');
  const firstName = isGuest ? 'there' : rawName.split(' ')[0];

  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [categories, setCategories] = useState<{ slug: string; label: string; icon: any }[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [requestText, setRequestText] = useState('');

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.5)).current;
  const gradientAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(gradientAnim, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(gradientAnim, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.3,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pulseOpacity, {
            toValue: 0,
            duration: 1500,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.5,
            duration: 1500,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ])
    ).start();

    // Fetch dynamic categories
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
          const popular = mapped.slice(0, 7);
          popular.push({ slug: 'more', label: 'More', icon: 'grid' as any });
          setCategories(popular);
        } else {
          // Fallback list
          const fallback = [
            { slug: 'ac-technician', label: 'AC Repair', icon: 'wind' as any },
            { slug: 'electrician', label: 'Electrician', icon: 'zap' as any },
            { slug: 'plumber', label: 'Plumber', icon: 'droplet' as any },
            { slug: 'painter', label: 'Painter', icon: 'edit-3' as any },
            { slug: 'carpenter', label: 'Carpenter', icon: 'tool' as any },
            { slug: 'cleaner', label: 'Cleaning', icon: 'trash-2' as any },
            { slug: 'mechanic', label: 'Mechanic', icon: 'settings' as any },
            { slug: 'more', label: 'More', icon: 'grid' as any },
          ];
          setCategories(fallback);
        }
      } catch (e) {
        console.warn('[Home] Category load error:', e);
      }
    };
    fetchCategories();

    // Skip fetching providers for guests — they see a sign-in prompt instead
    if (isGuest) { setLoading(false); return; }

    const loadProviders = async () => {
      try {
        const r = await getTopProviders(4);
        if (r.data && r.data.length > 0) {
          const sorted = (r.data as Provider[]).sort((a, b) => b.trust_score - a.trust_score);
          setProviders(sorted);
        } else {
          // Fallback: try loading without status filter
          console.log('[Home] No "available" providers, trying all...');
          const { data } = await supabase
            .from('providers')
            .select('*, service_categories(name, slug, icon)')
            .not('user_id', 'is', null) // Only show registered providers
            .order('trust_score', { ascending: false })
            .limit(4);
          if (data && data.length > 0) {
            setProviders(data as Provider[]);
          }
        }
      } catch (e) {
        console.warn('[Home] Provider load error:', e);
      } finally {
        setLoading(false);
      }
    };
    loadProviders();
  }, [isGuest]);

  // Auth gate modal state
  const [gateVisible, setGateVisible] = useState(false);
  const [gateAction, setGateAction] = useState('');

  /** Show themed login/signup modal for guest users */
  const showGuestPrompt = (action: string) => {
    setGateAction(action);
    setGateVisible(true);
  };

  const handleRequestSubmit = () => {
    if (requestText.trim()) {
      if (isGuest) { showGuestPrompt('use the AI assistant'); return; }
      router.push(`/(tabs)/chat?initialText=${encodeURIComponent(requestText.trim())}`);
      setRequestText('');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── App Bar ───────────────────────────────────────────── */}
      <LockedHeader
        title="Ustad G"
        showBack={false}
        showBell={true}
        onBellPress={() => {
          if (isGuest) showGuestPrompt('view notifications');
          else router.push('/notifications-list' as any);
        }}
        rightElement={
          <View style={styles.appBarRight}>
            {/* Location pill */}
            <Pressable
              style={styles.locationPill}
              onPress={() => {
                if (isGuest) {
                  showGuestPrompt('set your location');
                } else {
                  setLocationModalVisible(true);
                }
              }}
            >
              <Feather name="map-pin" size={12} color={colors.textSecondary} />
              <Text style={styles.locationText}>{profile?.area || 'Select Area'}</Text>
              <Feather name="chevron-down" size={12} color={colors.textSecondary} />
            </Pressable>

            {/* Bell button */}
            <Pressable
              style={styles.bellBtn}
              onPress={() => {
                if (isGuest) showGuestPrompt('view notifications');
                else router.push('/notifications-list' as any);
              }}
            >
              <Feather name="bell" size={18} color={colors.textPrimary} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={{ fontSize: 8, fontWeight: '800', color: '#FFF' }}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        }
      />

      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* ── Greeting ──────────────────────────────────────── */}
          <View style={styles.greetingWrap}>
            <Text style={styles.greeting}>Hello, <Text style={styles.greeting2}>{firstName}!</Text> </Text>
            <Text style={styles.greetingSub}>What service do you need today?</Text>
          </View>

          {/* ── Large Voice Component Box ─────────────────────── */}
          <View style={[styles.voiceBoxContainer, shadows.md]}>
            <LinearGradient
              colors={['#0B0B0B', '#1C1A14']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: gradientAnim }]}>
              <LinearGradient
                colors={['#1C1A14', '#FFC21A']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <Pressable 
              style={styles.voiceBox}
              onPress={() => {
                if (isGuest) { showGuestPrompt('use the AI assistant'); return; }
                router.push('/gemini-voice' as any);
              }}
            >
              <View style={styles.voiceIconContainer}>
                <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseAnim }], opacity: pulseOpacity }]} />
                <View style={styles.micCircle}>
                  <Feather name="phone" size={40} color={colors.primary} />
                </View>
              </View>
              <Text style={[styles.voiceTitle, { color: '#FFC21A' }]}>Call Now</Text>
              <Text style={[styles.voiceSubtitle, { color: 'rgba(255,255,255,0.7)' }]}>e.g., "Mujhe AC repair karwana hai"</Text>
            </Pressable>

            {/* ── Manual Request Input ──────────────────────────── */}
            <View style={styles.requestContainer}>
              <TextInput
                style={styles.requestInput}
                placeholder="Or type your request here..."
                placeholderTextColor={colors.textTertiary}
                value={requestText}
                onChangeText={setRequestText}
                onSubmitEditing={handleRequestSubmit}
                returnKeyType="send"
              />
              <Pressable 
                style={styles.sendBtn}
                onPress={handleRequestSubmit}
              >
                <Feather name="send" size={16} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          {/* ── Popular Categories ────────────────────────────── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Popular Services</Text>
            <Pressable onPress={() => router.push('/(tabs)/services')}>
              <Text style={styles.sectionLink}>View All</Text>
            </Pressable>
          </View>

          <View style={styles.categoriesGrid}>
            {categories.map((cat) => (
              <Pressable
                key={cat.slug}
                style={[styles.catCard, shadows.sm]}
                onPress={() => {
                  if (cat.slug === 'more') {
                    router.push('/(tabs)/services');
                  } else {
                    router.push({
                      pathname: '/service-browse',
                      params: { slug: cat.slug, label: cat.label },
                    });
                  }
                }}
              >
                <View style={styles.catIcon}>
                  <Feather name={cat.icon} size={22} color={colors.textPrimary} />
                </View>
                <Text style={styles.catLabel} numberOfLines={1}>{cat.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* ── Top Rated Providers ───────────────────────────── */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Top Rated</Text>
            {!isGuest && (
              <Pressable onPress={() => router.push('/(tabs)/services')}>
                <Text style={styles.sectionLink}>See All</Text>
              </Pressable>
            )}
          </View>

          {isGuest ? (
            /* ── Guest sign-in prompt (replaces provider list) ── */
            <View style={{
              backgroundColor: colors.surface,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 28,
              alignItems: 'center',
              marginBottom: spacing.lg,
              ...shadows.sm,
            }}>
              <View style={{
                width: 56, height: 56, borderRadius: 28,
                backgroundColor: colors.accentLight,
                alignItems: 'center', justifyContent: 'center',
                marginBottom: 14, borderWidth: 1.5, borderColor: colors.accentSoft,
              }}>
                <Feather name="users" size={24} color={colors.accent} />
              </View>
              <Text style={{
                fontSize: 17, fontWeight: '800', color: colors.textPrimary,
                marginBottom: 6, textAlign: 'center',
              }}>Sign in to view providers</Text>
              <Text style={{
                fontSize: 13, fontWeight: '500', color: colors.textSecondary,
                textAlign: 'center', lineHeight: 19, marginBottom: 20,
              }}>Create an account or sign in to discover top-rated service providers in your area.</Text>
              <Pressable
                style={{
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                  gap: 8, backgroundColor: colors.primary, borderRadius: 999,
                  paddingVertical: 13, width: '100%', marginBottom: 8, ...shadows.md,
                }}
                onPress={() => router.push('/(auth)/login')}
              >
                <Feather name="log-in" size={15} color="#FFFFFF" />
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>Sign In</Text>
              </Pressable>
              <Pressable
                style={{
                  alignItems: 'center', justifyContent: 'center',
                  backgroundColor: colors.background, borderRadius: 999,
                  paddingVertical: 13, width: '100%',
                  borderWidth: 1.5, borderColor: colors.border,
                }}
                onPress={() => router.push('/(auth)/register')}
              >
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary }}>Create Account</Text>
              </Pressable>
            </View>
          ) : loading ? (
            <ActivityIndicator color={colors.accent} style={{ marginVertical: spacing.xl }} />
          ) : providers.length === 0 ? (
            <Text style={styles.emptyText}>No providers available yet.</Text>
          ) : (
            providers.map((p) => (
              <ProviderCard
                key={p.id}
                businessName={p.business_name}
                categoryName={(p as any).service_categories?.name || ''}
                rating={Number(p.rating)}
                completedJobs={p.completed_jobs}
                distance={p.area}
                area={p.area}
                verified={p.verified}
                trustScore={p.trust_score}
                profileImageUrl={p.profile_image_url}
                onTimeRate={p.trust_score > 90 ? 98 : 92}
                cancellationRate={p.trust_score > 90 ? 1 : 4}
                onPress={() =>
                  router.push({ pathname: '/provider-detail', params: { providerId: p.id } })
                }
              />
            ))
          )}

        </View>
      </ScrollView>

      {/* Location Picker (Google Maps) */}
      <LocationPickerModal
        visible={locationModalVisible}
        onClose={() => setLocationModalVisible(false)}
        initialLatitude={profile?.latitude}
        initialLongitude={profile?.longitude}
        initialArea={profile?.area}
        onSave={async ({ latitude, longitude, area, city }) => {
          await updateProfile({ latitude, longitude, area, city: city || profile?.city });
          setLocationModalVisible(false);
        }}
      />

      {/* Auth Gate Modal */}
      <AuthGateModal
        visible={gateVisible}
        onClose={() => setGateVisible(false)}
        action={gateAction}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingBottom: LIST_BOTTOM_PADDING + 40,
  },

  // ── App Bar ────────────────────────────
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.ml,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandName: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  brandG: {
    color: colors.accent,
  },
  appBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.chip,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationText: {
    fontSize: typography.sizes.xs,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  bellBtn: {
    position: 'relative',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF3B30',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  content: {
    paddingHorizontal: spacing.ml,
    paddingTop: spacing.sm,
  },

  // ── Greeting ────────────────────────────
  greetingWrap: {
    marginBottom: spacing.xl,
    paddingTop: spacing.xs,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
    letterSpacing: -0.5,
  },
    greeting2: {
    fontSize: 26,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  greetingSub: {
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    fontWeight: '500',
  },

  // ── Large Voice Component Box ──────────
  voiceBoxContainer: {
    borderRadius: 32,
    padding: spacing.xl,
    marginBottom: spacing.xl,
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: colors.accentDeep,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  voiceBox: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: spacing.md,
  },
  voiceIconContainer: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  pulseRing: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.accent,
  },
  micCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFC21A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 2,
    borderColor: '#FFF',
  },
  voiceTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  voiceSubtitle: {
    fontSize: typography.sizes.sm,
    color: 'rgba(0,0,0,0.6)',
    fontWeight: '500',
  },
  requestContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginTop: spacing.md,
    width: '100%',
  },
  requestInput: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
    fontWeight: '500',
    minHeight: 36,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },

  // ── Promo card ──────────────────────────
  promoCard: {
    backgroundColor: colors.accentLight,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.accentSoft,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  promoIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 194, 26, 0.30)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoText: { flex: 1 },
  promoTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  promoSub: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    lineHeight: 17,
    fontWeight: '500',
  },

  // ── Section headers ─────────────────────
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.ms,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionLink: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.accent,
  },

  // ── Category grid ───────────────────────
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
    justifyContent: 'space-between',
  },
  catCard: {
    width: '23%',
    aspectRatio: 1,
    backgroundColor: colors.surface,
    borderRadius: 20,
    shadowColor: colors.textPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
    gap: 8,
  },
  catIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F7F4EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },

  emptyText: {
    textAlign: 'center',
    color: colors.textTertiary,
    fontSize: typography.sizes.sm,
    marginVertical: spacing.xl,
  },
  
  // ── Modal Styles ────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    padding: spacing.xl,
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  areaOption: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  areaOptionText: {
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  modalCloseBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: radii.full,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textOnPrimary,
  },
});
