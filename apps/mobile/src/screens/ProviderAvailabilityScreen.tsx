/**
 * ProviderAvailabilityScreen — Manage availability time slots
 *
 * Providers can:
 *   - View their current slots for upcoming days
 *   - Add new time slots for specific dates
 *   - Delete existing slots
 *   - Quick-generate common slot patterns
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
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
import type { AvailabilitySlot } from '../../../../packages/shared/types';

// ─── Quick-add presets ────────────────────────────────────────────
const QUICK_PRESETS = [
  { label: 'Morning', icon: 'sunrise' as const, slots: [
    { start: '08:00', end: '09:00' },
    { start: '09:00', end: '10:00' },
    { start: '10:00', end: '11:00' },
    { start: '11:00', end: '12:00' },
  ]},
  { label: 'Afternoon', icon: 'sun' as const, slots: [
    { start: '12:00', end: '13:00' },
    { start: '13:00', end: '14:00' },
    { start: '14:00', end: '15:00' },
    { start: '15:00', end: '16:00' },
  ]},
  { label: 'Evening', icon: 'sunset' as const, slots: [
    { start: '16:00', end: '17:00' },
    { start: '17:00', end: '18:00' },
    { start: '18:00', end: '19:00' },
    { start: '19:00', end: '20:00' },
  ]},
  { label: 'Full Day', icon: 'clock' as const, slots: [
    { start: '08:00', end: '09:00' },
    { start: '09:00', end: '10:00' },
    { start: '10:00', end: '11:00' },
    { start: '11:00', end: '12:00' },
    { start: '12:00', end: '13:00' },
    { start: '13:00', end: '14:00' },
    { start: '14:00', end: '15:00' },
    { start: '15:00', end: '16:00' },
    { start: '16:00', end: '17:00' },
    { start: '17:00', end: '18:00' },
    { start: '18:00', end: '19:00' },
    { start: '19:00', end: '20:00' },
  ]},
];

// ─── Individual time slot options for custom add ──────────────────
const TIME_OPTIONS = Array.from({ length: 14 }, (_, i) => {
  const hour = 7 + i; // 7 AM to 8 PM
  const start = `${String(hour).padStart(2, '0')}:00`;
  const end = `${String(hour + 1).padStart(2, '0')}:00`;
  return { start, end };
});

// ─── Helpers ──────────────────────────────────────────────────────
function getDateLabel(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  const now = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(now.getDate() + 1);
  if (date.toDateString() === now.toDateString()) return 'Today';
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(t: string): string {
  if (!t) return '';
  const [h, m] = t.split(':');
  const hr = parseInt(h);
  return `${hr % 12 || 12}:${m || '00'} ${hr >= 12 ? 'PM' : 'AM'}`;
}

function getNextDays(count: number): string[] {
  const days: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
}

// ─── Main Screen ──────────────────────────────────────────────────
export default function ProviderAvailabilityScreen() {
  const router = useRouter();
  const { user } = useAuthStore();

  const [providerId, setProviderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(getNextDays(1)[0]);
  const [showAddModal, setShowAddModal] = useState(false);

  const days = getNextDays(7); // Show 7 days ahead

  // ── Load provider ID ────────────────────────────────────────────
  useEffect(() => {
    const loadProvider = async () => {
      if (!user?.id) return;
      const { data } = await supabase
        .from('providers')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (data) setProviderId(data.id);
    };
    loadProvider();
  }, [user?.id]);

  // ── Load slots when date or provider changes ───────────────────
  const loadSlots = useCallback(async () => {
    if (!providerId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('availability_slots')
      .select('*')
      .eq('provider_id', providerId)
      .eq('slot_date', selectedDate)
      .order('start_time');

    if (error) {
      console.warn('[Availability] Load error:', error.message);
    } else {
      setSlots((data || []) as AvailabilitySlot[]);
    }
    setLoading(false);
  }, [providerId, selectedDate]);

  useFocusEffect(useCallback(() => { loadSlots(); }, [loadSlots]));

  // ── Add slots via preset ────────────────────────────────────────
  const addPresetSlots = async (preset: typeof QUICK_PRESETS[0]) => {
    if (!providerId) return;
    setSaving(true);

    // Filter out slots that already exist
    const existingTimes = new Set(slots.map(s => s.start_time.substring(0, 5)));
    const newSlots = preset.slots.filter(s => !existingTimes.has(s.start));

    if (newSlots.length === 0) {
      Alert.alert('Already Added', `All ${preset.label.toLowerCase()} slots are already added for ${getDateLabel(selectedDate)}.`);
      setSaving(false);
      return;
    }

    const rows = newSlots.map(s => ({
      provider_id: providerId,
      slot_date: selectedDate,
      start_time: s.start,
      end_time: s.end,
      status: 'available',
    }));

    const { error } = await supabase.from('availability_slots').insert(rows);
    if (error) {
      console.warn('[Availability] Insert error:', error.message);
      Alert.alert('Error', 'Failed to add slots. Please try again.');
    } else {
      await loadSlots();
    }
    setSaving(false);
  };

  // ── Add a single custom slot ────────────────────────────────────
  const addSingleSlot = async (start: string, end: string) => {
    if (!providerId) return;

    // Check if already exists
    const existingTimes = new Set(slots.map(s => s.start_time.substring(0, 5)));
    if (existingTimes.has(start)) {
      Alert.alert('Already Added', `${formatTime(start)} slot already exists.`);
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('availability_slots').insert({
      provider_id: providerId,
      slot_date: selectedDate,
      start_time: start,
      end_time: end,
      status: 'available',
    });

    if (error) {
      console.warn('[Availability] Insert error:', error.message);
      Alert.alert('Error', 'Failed to add slot.');
    } else {
      await loadSlots();
    }
    setSaving(false);
    setShowAddModal(false);
  };

  // ── Delete a slot ───────────────────────────────────────────────
  const deleteSlot = (slot: AvailabilitySlot) => {
    if (slot.status === 'booked') {
      Alert.alert('Cannot Delete', 'This slot has been booked by a customer. Cancel the booking first.');
      return;
    }

    Alert.alert(
      'Delete Slot',
      `Remove the ${formatTime(slot.start_time)} – ${formatTime(slot.end_time)} slot?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('availability_slots')
              .delete()
              .eq('id', slot.id);
            if (error) {
              Alert.alert('Error', 'Failed to delete slot.');
            } else {
              setSlots(prev => prev.filter(s => s.id !== slot.id));
            }
          },
        },
      ],
    );
  };

  // ── Delete all slots for the day ────────────────────────────────
  const clearDay = () => {
    const availableSlots = slots.filter(s => s.status === 'available');
    if (availableSlots.length === 0) {
      Alert.alert('Nothing to clear', 'No available slots to remove.');
      return;
    }

    Alert.alert(
      'Clear All Slots',
      `Remove all ${availableSlots.length} available slot${availableSlots.length > 1 ? 's' : ''} for ${getDateLabel(selectedDate)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('availability_slots')
              .delete()
              .eq('provider_id', providerId!)
              .eq('slot_date', selectedDate)
              .eq('status', 'available');
            if (error) {
              Alert.alert('Error', 'Failed to clear slots.');
            } else {
              await loadSlots();
            }
          },
        },
      ],
    );
  };

  const availableCount = slots.filter(s => s.status === 'available').length;
  const bookedCount = slots.filter(s => s.status === 'booked' || s.status === 'reserved').length;

  return (
    <View style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ HEADER ════════════════════════════════════════════════════ */}
      <SafeAreaView style={st.headerSafe} edges={['top']}>
        <LockedHeader
          title="My Availability"
          subtitle={`${availableCount} open slot${availableCount !== 1 ? 's' : ''} • ${bookedCount} booked`}
          showBack={true}
        />
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={[st.scroll, { paddingBottom: LIST_BOTTOM_PADDING + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Date Selector ──────────────────────────────────────── */}
        <Text style={st.sectionTitle}>Select Date</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={st.dateRow}
        >
          {days.map(d => {
            const active = d === selectedDate;
            const dayObj = new Date(d + 'T00:00:00');
            const dayName = dayObj.toLocaleDateString('en-US', { weekday: 'short' });
            const dayNum = dayObj.getDate();
            const isToday = d === getNextDays(1)[0];
            return (
              <Pressable
                key={d}
                style={[st.dateCard, active && st.dateCardActive, shadows.sm]}
                onPress={() => setSelectedDate(d)}
              >
                <Text style={[st.dateDayName, active && st.dateDayNameActive]}>
                  {isToday ? 'Today' : dayName}
                </Text>
                <Text style={[st.dateDayNum, active && st.dateDayNumActive]}>{dayNum}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* ── Quick Add Presets ───────────────────────────────────── */}
        <View style={st.sectionRow}>
          <Text style={st.sectionTitle}>Quick Add</Text>
          {slots.length > 0 && (
            <Pressable onPress={clearDay} style={st.clearBtn}>
              <Feather name="trash-2" size={13} color="#EF4444" />
              <Text style={st.clearBtnText}>Clear Day</Text>
            </Pressable>
          )}
        </View>

        <View style={st.presetsRow}>
          {QUICK_PRESETS.map(preset => (
            <Pressable
              key={preset.label}
              style={[st.presetCard, shadows.sm]}
              onPress={() => addPresetSlots(preset)}
              disabled={saving}
            >
              <View style={st.presetIcon}>
                <Feather name={preset.icon} size={18} color={colors.accent} />
              </View>
              <Text style={st.presetLabel}>{preset.label}</Text>
              <Text style={st.presetCount}>{preset.slots.length} slots</Text>
            </Pressable>
          ))}
        </View>

        {/* ── Current Slots ──────────────────────────────────────── */}
        <View style={st.sectionRow}>
          <Text style={st.sectionTitle}>{getDateLabel(selectedDate)}'s Slots</Text>
          <Pressable onPress={() => setShowAddModal(!showAddModal)} style={st.addBtn}>
            <Feather name={showAddModal ? 'x' : 'plus'} size={14} color={colors.primary} />
            <Text style={st.addBtnText}>{showAddModal ? 'Close' : 'Add Slot'}</Text>
          </Pressable>
        </View>

        {/* ── Custom Add Panel ────────────────────────────────────── */}
        {showAddModal && (
          <View style={[st.addPanel, shadows.sm]}>
            <Text style={st.addPanelTitle}>Tap a time to add:</Text>
            <View style={st.addGrid}>
              {TIME_OPTIONS.map(opt => {
                const exists = slots.some(s => s.start_time.substring(0, 5) === opt.start);
                return (
                  <Pressable
                    key={opt.start}
                    style={[st.addSlot, exists && st.addSlotDisabled]}
                    onPress={() => !exists && addSingleSlot(opt.start, opt.end)}
                    disabled={exists || saving}
                  >
                    <Text style={[st.addSlotText, exists && st.addSlotTextDisabled]}>
                      {formatTime(opt.start)}
                    </Text>
                    {exists && <Feather name="check" size={11} color={colors.textTertiary} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {loading ? (
          <ActivityIndicator color={colors.accent} style={{ marginVertical: spacing.xl }} />
        ) : slots.length === 0 ? (
          <View style={[st.emptyCard, shadows.sm]}>
            <View style={st.emptyIcon}>
              <Feather name="clock" size={28} color={colors.accent} />
            </View>
            <Text style={st.emptyTitle}>No slots for {getDateLabel(selectedDate)}</Text>
            <Text style={st.emptySub}>
              Use the quick add buttons above or tap "Add Slot" to create individual time slots.
            </Text>
          </View>
        ) : (
          <View style={st.slotsList}>
            {slots.map(slot => {
              const isBooked = slot.status === 'booked' || slot.status === 'reserved';
              return (
                <View key={slot.id} style={[st.slotCard, isBooked && st.slotCardBooked, shadows.sm]}>
                  <View style={st.slotLeft}>
                    <View style={[st.slotDot, { backgroundColor: isBooked ? '#EF4444' : '#22C55E' }]} />
                    <View>
                      <Text style={st.slotTime}>
                        {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                      </Text>
                      <Text style={[st.slotStatus, isBooked && st.slotStatusBooked]}>
                        {isBooked ? '🔒 Booked' : '✓ Available'}
                      </Text>
                    </View>
                  </View>
                  {!isBooked && (
                    <Pressable
                      style={st.deleteBtn}
                      onPress={() => deleteSlot(slot)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Feather name="x" size={16} color="#EF4444" />
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {/* ── Info Card ──────────────────────────────────────────── */}
        <View style={[st.infoCard, shadows.sm]}>
          <Feather name="info" size={16} color="#003A70" />
          <Text style={st.infoText}>
            Customers will see your available slots when viewing your profile. Only "available" slots can be booked — booked slots are locked.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────
const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  headerSafe: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.divider },
  scroll: { paddingHorizontal: spacing.md, paddingTop: spacing.md },

  /* Section header */
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  sectionTitle: { fontSize: typography.sizes.lg, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },

  /* Date selector */
  dateRow: { flexDirection: 'row', gap: spacing.sm, paddingBottom: spacing.lg, paddingRight: spacing.md },
  dateCard: {
    width: 72, alignItems: 'center', paddingVertical: 14,
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1.5, borderColor: colors.border,
  },
  dateCardActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  dateDayName: { fontSize: 11, fontWeight: '600', color: colors.textSecondary, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  dateDayNameActive: { color: '#FFFFFF' },
  dateDayNum: { fontSize: 22, fontWeight: '800', color: colors.textPrimary },
  dateDayNumActive: { color: '#FFFFFF' },

  /* Quick presets */
  presetsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  presetCard: {
    width: '47.5%', backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md,
    alignItems: 'center', gap: 6,
  },
  presetIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  presetLabel: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  presetCount: { fontSize: typography.sizes.xxs, fontWeight: '600', color: colors.textTertiary },

  /* Clear / Add buttons */
  clearBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: radii.chip, backgroundColor: '#FEF2F2',
    borderWidth: 1, borderColor: '#FECACA',
  },
  clearBtnText: { fontSize: 11, fontWeight: '700', color: '#EF4444' },

  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: radii.chip, backgroundColor: colors.accentLight,
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  addBtnText: { fontSize: 11, fontWeight: '700', color: colors.primary },

  /* Add panel */
  addPanel: {
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    padding: spacing.md, marginBottom: spacing.lg,
  },
  addPanelTitle: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  addGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  addSlot: {
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radii.chip, backgroundColor: colors.accentLight,
    borderWidth: 1, borderColor: colors.accentSoft,
    flexDirection: 'row', alignItems: 'center', gap: 4,
  },
  addSlotDisabled: { backgroundColor: colors.background, borderColor: colors.border },
  addSlotText: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.accentDeep },
  addSlotTextDisabled: { color: colors.textTertiary },

  /* Slots list */
  slotsList: { gap: spacing.xs, marginBottom: spacing.lg },
  slotCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    padding: spacing.md,
  },
  slotCardBooked: { borderColor: '#FECACA', backgroundColor: '#FFFBFB' },
  slotLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms },
  slotDot: { width: 10, height: 10, borderRadius: 5 },
  slotTime: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  slotStatus: { fontSize: typography.sizes.xxs, fontWeight: '600', color: '#22C55E', marginTop: 2 },
  slotStatusBooked: { color: '#EF4444' },
  deleteBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#FECACA',
  },

  /* Empty state */
  emptyCard: {
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    padding: spacing.xl, alignItems: 'center', marginBottom: spacing.lg,
  },
  emptyIcon: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.ms,
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  emptyTitle: { fontSize: typography.sizes.md, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  emptySub: { fontSize: typography.sizes.xs, color: colors.textSecondary, fontWeight: '500', textAlign: 'center', lineHeight: 18 },

  /* Info card */
  infoCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
    backgroundColor: '#F0F9FF', borderRadius: radii.card,
    borderWidth: 1, borderColor: '#BAE0FF',
    padding: spacing.md, marginBottom: spacing.lg,
  },
  infoText: { flex: 1, fontSize: typography.sizes.xs, color: '#003A70', lineHeight: 18, fontWeight: '500' },
});
