/**
 * ProviderAvailabilityScreen - provider time slot management.
 *
 * Providers can add, edit, delete, view, and manually block slots for
 * phone/in-person bookings. App-booked and manual/offline slots are locked
 * from duplicate booking.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import { createManualBooking, updateProviderSlot } from '../services/bookings';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';
import type { AvailabilitySlot } from '../../../../packages/shared/types';

type TimeOption = { start: string; end: string };
type SlotStatus = AvailabilitySlot['status'] | 'unavailable';

const QUICK_PRESETS = [
  { label: 'Morning', icon: 'sunrise' as const, slots: [
    { start: '08:00', end: '09:00' },
    { start: '09:00', end: '10:00' },
    { start: '10:00', end: '11:00' },
    { start: '11:00', end: '12:00' },
  ] },
  { label: 'Afternoon', icon: 'sun' as const, slots: [
    { start: '12:00', end: '13:00' },
    { start: '13:00', end: '14:00' },
    { start: '14:00', end: '15:00' },
    { start: '15:00', end: '16:00' },
  ] },
  { label: 'Evening', icon: 'sunset' as const, slots: [
    { start: '16:00', end: '17:00' },
    { start: '17:00', end: '18:00' },
    { start: '18:00', end: '19:00' },
    { start: '19:00', end: '20:00' },
  ] },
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
  ] },
];

const TIME_OPTIONS: TimeOption[] = Array.from({ length: 14 }, (_, i) => {
  const hour = 7 + i;
  return {
    start: `${String(hour).padStart(2, '0')}:00`,
    end: `${String(hour + 1).padStart(2, '0')}:00`,
  };
});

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
  const hr = parseInt(h, 10);
  return `${hr % 12 || 12}:${m || '00'} ${hr >= 12 ? 'PM' : 'AM'}`;
}

function normalizeTime(t: string): string {
  return t.length === 5 ? `${t}:00` : t;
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

function isLocked(slot: AvailabilitySlot): boolean {
  return slot.status === 'booked' || slot.status === 'reserved';
}

function isActiveSlot(slot: AvailabilitySlot): boolean {
  return !['cancelled', 'unavailable'].includes(slot.status as SlotStatus);
}

function hasOverlap(start: string, end: string, slot: AvailabilitySlot): boolean {
  const candidateStart = normalizeTime(start);
  const candidateEnd = normalizeTime(end);
  return candidateStart < normalizeTime(slot.end_time) && candidateEnd > normalizeTime(slot.start_time);
}

function getSlotMeta(slot: AvailabilitySlot) {
  if (slot.status === 'available') {
    return { label: 'Available', color: '#15803D', bg: '#F0FDF4', border: '#BBF7D0', icon: 'check-circle' as const };
  }
  if (slot.status === 'reserved') {
    return { label: 'Reserved', color: '#92400E', bg: '#FFFBEB', border: '#FDE68A', icon: 'clock' as const };
  }
  if (slot.status === 'cancelled' || (slot.status as SlotStatus) === 'unavailable') {
    return { label: 'Unavailable', color: '#6B7280', bg: '#F9FAFB', border: '#E5E7EB', icon: 'slash' as const };
  }
  if (slot.booking_source === 'manual' || slot.booking_source === 'offline') {
    return { label: 'Offline booking', color: '#7C2D12', bg: '#FFF7ED', border: '#FED7AA', icon: 'phone' as const };
  }
  return { label: 'Booked through app', color: '#991B1B', bg: '#FEF2F2', border: '#FECACA', icon: 'lock' as const };
}

export default function ProviderAvailabilityScreen() {
  const { user } = useAuthStore();

  const [providerId, setProviderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(getNextDays(1)[0]);
  const [showAddPanel, setShowAddPanel] = useState(false);

  const [manualSlot, setManualSlot] = useState<AvailabilitySlot | null>(null);
  const [manualPanelOpen, setManualPanelOpen] = useState(false);
  const [manualTime, setManualTime] = useState<TimeOption | null>(null);
  const [manualCustomerName, setManualCustomerName] = useState('');
  const [manualCustomerPhone, setManualCustomerPhone] = useState('');
  const [manualNotes, setManualNotes] = useState('');

  const [editSlot, setEditSlot] = useState<AvailabilitySlot | null>(null);
  const [editTime, setEditTime] = useState<TimeOption | null>(null);

  const days = useMemo(() => getNextDays(7), []);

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

  const slotConflicts = useCallback((start: string, end: string, ignoreSlotId?: string) => (
    slots.some(slot => slot.id !== ignoreSlotId && isActiveSlot(slot) && hasOverlap(start, end, slot))
  ), [slots]);

  const addPresetSlots = async (preset: typeof QUICK_PRESETS[0]) => {
    if (!providerId) return;
    setSaving(true);

    const newSlots = preset.slots.filter(s => !slotConflicts(s.start, s.end));

    if (newSlots.length === 0) {
      Alert.alert('Already Added', `All ${preset.label.toLowerCase()} slots already exist or conflict for ${getDateLabel(selectedDate)}.`);
      setSaving(false);
      return;
    }

    const rows = newSlots.map(s => ({
      provider_id: providerId,
      slot_date: selectedDate,
      start_time: s.start,
      end_time: s.end,
      status: 'available',
      booking_source: null,
      booked_by_user_id: null,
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

  const addSingleSlot = async (start: string, end: string) => {
    if (!providerId) return;
    if (slotConflicts(start, end)) {
      Alert.alert('Time Conflict', `${formatTime(start)} conflicts with an existing slot.`);
      return;
    }

    setSaving(true);
    const { error } = await supabase.from('availability_slots').insert({
      provider_id: providerId,
      slot_date: selectedDate,
      start_time: start,
      end_time: end,
      status: 'available',
      booking_source: null,
      booked_by_user_id: null,
    });

    if (error) {
      console.warn('[Availability] Insert error:', error.message);
      Alert.alert('Error', 'Failed to add slot.');
    } else {
      await loadSlots();
    }
    setSaving(false);
    setShowAddPanel(false);
  };

  const deleteSlot = (slot: AvailabilitySlot) => {
    if (isLocked(slot)) {
      Alert.alert('Cannot Delete', 'Booked and reserved slots are locked. Cancel the booking first.');
      return;
    }

    Alert.alert(
      'Delete Slot',
      `Remove ${formatTime(slot.start_time)} - ${formatTime(slot.end_time)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await supabase
              .from('availability_slots')
              .delete()
              .eq('id', slot.id)
              .eq('status', 'available');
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

  const clearDay = () => {
    const availableSlots = slots.filter(s => s.status === 'available');
    if (availableSlots.length === 0) {
      Alert.alert('Nothing to clear', 'No available slots to remove.');
      return;
    }

    Alert.alert(
      'Clear Available Slots',
      `Remove ${availableSlots.length} available slot${availableSlots.length > 1 ? 's' : ''} for ${getDateLabel(selectedDate)}?`,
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
            if (error) Alert.alert('Error', 'Failed to clear slots.');
            else await loadSlots();
          },
        },
      ],
    );
  };

  const openManualBooking = (slot?: AvailabilitySlot) => {
    if (slot && slot.status !== 'available') {
      Alert.alert('Slot Locked', 'Only available slots can be marked as offline bookings.');
      return;
    }
    setManualSlot(slot || null);
    setManualTime(slot ? {
      start: slot.start_time.substring(0, 5),
      end: slot.end_time.substring(0, 5),
    } : null);
    setManualCustomerName('');
    setManualCustomerPhone('');
    setManualNotes('');
    setManualPanelOpen(true);
  };

  const closeManualBooking = () => {
    setManualPanelOpen(false);
    setManualSlot(null);
    setManualTime(null);
    setManualCustomerName('');
    setManualCustomerPhone('');
    setManualNotes('');
  };

  const saveManualBooking = async () => {
    if (!providerId || !manualTime) {
      Alert.alert('Choose Time', 'Select a time slot to block.');
      return;
    }

    if (!manualSlot && slotConflicts(manualTime.start, manualTime.end)) {
      Alert.alert('Time Conflict', 'This time conflicts with an existing slot.');
      return;
    }

    setSaving(true);
    const result = await createManualBooking({
      providerId,
      slotId: manualSlot?.id,
      date: selectedDate,
      startTime: manualTime.start,
      endTime: manualTime.end,
      customerName: manualCustomerName,
      customerPhone: manualCustomerPhone,
      notes: manualNotes,
      source: 'offline',
    });
    setSaving(false);

    if (result.error) {
      Alert.alert('Could Not Block Slot', result.error);
      return;
    }

    closeManualBooking();
    await loadSlots();
  };

  const openEditSlot = (slot: AvailabilitySlot) => {
    if (slot.status !== 'available') {
      Alert.alert('Slot Locked', 'Only available slots can be edited.');
      return;
    }
    setEditSlot(slot);
    setEditTime({
      start: slot.start_time.substring(0, 5),
      end: slot.end_time.substring(0, 5),
    });
  };

  const saveEditSlot = async () => {
    if (!providerId || !editSlot || !editTime) return;

    if (slotConflicts(editTime.start, editTime.end, editSlot.id)) {
      Alert.alert('Time Conflict', 'This time conflicts with another slot.');
      return;
    }

    setSaving(true);
    const result = await updateProviderSlot({
      providerId,
      slotId: editSlot.id,
      date: selectedDate,
      startTime: editTime.start,
      endTime: editTime.end,
    });
    setSaving(false);

    if (result.error) {
      Alert.alert('Could Not Edit Slot', result.error);
      return;
    }

    setEditSlot(null);
    setEditTime(null);
    await loadSlots();
  };

  const availableCount = slots.filter(s => s.status === 'available').length;
  const appBookedCount = slots.filter(s => s.status === 'booked' && s.booking_source !== 'manual' && s.booking_source !== 'offline').length;
  const offlineCount = slots.filter(s => s.status === 'booked' && (s.booking_source === 'manual' || s.booking_source === 'offline')).length;
  const bookedCount = appBookedCount + offlineCount + slots.filter(s => s.status === 'reserved').length;

  return (
    <View style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <SafeAreaView style={st.headerSafe} edges={['top']}>
        <LockedHeader
          title="My Availability"
          subtitle={`${availableCount} free - ${appBookedCount} app - ${offlineCount} offline`}
          showBack={true}
        />
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={[st.scroll, { paddingBottom: LIST_BOTTOM_PADDING + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={st.sectionTitle}>Select Date</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.dateRow}>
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

        <View style={st.statsRow}>
          <View style={[st.statPill, shadows.sm]}>
            <Text style={st.statValue}>{availableCount}</Text>
            <Text style={st.statLabel}>Available</Text>
          </View>
          <View style={[st.statPill, shadows.sm]}>
            <Text style={st.statValue}>{bookedCount}</Text>
            <Text style={st.statLabel}>Booked</Text>
          </View>
          <View style={[st.statPill, shadows.sm]}>
            <Text style={st.statValue}>{offlineCount}</Text>
            <Text style={st.statLabel}>Offline</Text>
          </View>
        </View>

        <View style={st.sectionRow}>
          <Text style={st.sectionTitle}>Quick Add</Text>
          {slots.length > 0 && (
            <Pressable onPress={clearDay} style={st.clearBtn}>
              <Feather name="trash-2" size={13} color="#EF4444" />
              <Text style={st.clearBtnText}>Clear Free</Text>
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

        <View style={st.sectionRow}>
          <Text style={st.sectionTitle}>{getDateLabel(selectedDate)} Slots</Text>
          <View style={st.rowActions}>
            <Pressable onPress={() => openManualBooking()} style={st.manualBtn}>
              <Feather name="phone" size={14} color={colors.primary} />
              <Text style={st.addBtnText}>Offline</Text>
            </Pressable>
            <Pressable onPress={() => setShowAddPanel(!showAddPanel)} style={st.addBtn}>
              <Feather name={showAddPanel ? 'x' : 'plus'} size={14} color={colors.primary} />
              <Text style={st.addBtnText}>{showAddPanel ? 'Close' : 'Add'}</Text>
            </Pressable>
          </View>
        </View>

        {showAddPanel && (
          <View style={[st.panel, shadows.sm]}>
            <Text style={st.panelTitle}>Tap a free time to add</Text>
            <View style={st.addGrid}>
              {TIME_OPTIONS.map(opt => {
                const exists = slotConflicts(opt.start, opt.end);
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
                    {exists && <Feather name="lock" size={11} color={colors.textTertiary} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {manualPanelOpen && (
          <View style={[st.panel, shadows.md]}>
            <View style={st.panelHeader}>
              <Text style={st.panelTitle}>Book Slot Manually</Text>
              <Pressable onPress={closeManualBooking} style={st.iconBtn}>
                <Feather name="x" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>
            {!manualSlot && (
              <View style={st.addGrid}>
                {TIME_OPTIONS.map(opt => {
                  const blocked = slotConflicts(opt.start, opt.end);
                  const selected = manualTime?.start === opt.start;
                  return (
                    <Pressable
                      key={opt.start}
                      style={[st.addSlot, selected && st.addSlotSelected, blocked && st.addSlotDisabled]}
                      onPress={() => !blocked && setManualTime(opt)}
                      disabled={blocked}
                    >
                      <Text style={[st.addSlotText, selected && st.addSlotTextSelected, blocked && st.addSlotTextDisabled]}>
                        {formatTime(opt.start)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
            {manualTime && (
              <Text style={st.selectedTimeText}>
                Blocking {formatTime(manualTime.start)} - {formatTime(manualTime.end)}
              </Text>
            )}
            <TextInput
              value={manualCustomerName}
              onChangeText={setManualCustomerName}
              placeholder="Customer name (optional)"
              placeholderTextColor={colors.textTertiary}
              style={st.input}
            />
            <TextInput
              value={manualCustomerPhone}
              onChangeText={setManualCustomerPhone}
              placeholder="Phone number (optional)"
              placeholderTextColor={colors.textTertiary}
              keyboardType="phone-pad"
              style={st.input}
            />
            <TextInput
              value={manualNotes}
              onChangeText={setManualNotes}
              placeholder="Note or reason (optional)"
              placeholderTextColor={colors.textTertiary}
              style={[st.input, st.noteInput]}
              multiline
            />
            <Pressable style={[st.saveBtn, (!manualTime || saving) && st.disabledBtn]} onPress={saveManualBooking} disabled={!manualTime || saving}>
              <Feather name="lock" size={15} color={colors.primary} />
              <Text style={st.saveBtnText}>{saving ? 'Saving...' : 'Mark as Offline Booking'}</Text>
            </Pressable>
          </View>
        )}

        {editSlot && (
          <View style={[st.panel, shadows.md]}>
            <View style={st.panelHeader}>
              <Text style={st.panelTitle}>Edit Available Slot</Text>
              <Pressable onPress={() => setEditSlot(null)} style={st.iconBtn}>
                <Feather name="x" size={16} color={colors.textSecondary} />
              </Pressable>
            </View>
            <View style={st.addGrid}>
              {TIME_OPTIONS.map(opt => {
                const blocked = slotConflicts(opt.start, opt.end, editSlot.id);
                const selected = editTime?.start === opt.start;
                return (
                  <Pressable
                    key={opt.start}
                    style={[st.addSlot, selected && st.addSlotSelected, blocked && st.addSlotDisabled]}
                    onPress={() => !blocked && setEditTime(opt)}
                    disabled={blocked}
                  >
                    <Text style={[st.addSlotText, selected && st.addSlotTextSelected, blocked && st.addSlotTextDisabled]}>
                      {formatTime(opt.start)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable style={[st.saveBtn, (!editTime || saving) && st.disabledBtn]} onPress={saveEditSlot} disabled={!editTime || saving}>
              <Feather name="save" size={15} color={colors.primary} />
              <Text style={st.saveBtnText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
            </Pressable>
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
              Add availability, or block an offline booking so customers cannot take that time.
            </Text>
          </View>
        ) : (
          <View style={st.slotsList}>
            {slots.map(slot => {
              const meta = getSlotMeta(slot);
              const canEdit = slot.status === 'available';
              return (
                <View key={slot.id} style={[st.slotCard, { borderColor: meta.border, backgroundColor: meta.bg }, shadows.sm]}>
                  <View style={st.slotTop}>
                    <View style={st.slotLeft}>
                      <View style={[st.slotIcon, { backgroundColor: meta.color }]}>
                        <Feather name={meta.icon} size={12} color="#FFFFFF" />
                      </View>
                      <View style={st.slotInfo}>
                        <Text style={st.slotTime}>
                          {formatTime(slot.start_time)} - {formatTime(slot.end_time)}
                        </Text>
                        <Text style={[st.slotStatus, { color: meta.color }]}>{meta.label}</Text>
                      </View>
                    </View>
                    <View style={[st.badge, { borderColor: meta.border }]}>
                      <Text style={[st.badgeText, { color: meta.color }]}>
                        {slot.booking_source === 'app' ? 'App' : slot.booking_source === 'manual' ? 'Manual' : slot.booking_source === 'offline' ? 'Offline' : 'Free'}
                      </Text>
                    </View>
                  </View>

                  {(slot.manual_customer_name || slot.manual_customer_phone || slot.notes) && (
                    <View style={st.manualDetails}>
                      {!!slot.manual_customer_name && <Text style={st.manualText}>{slot.manual_customer_name}</Text>}
                      {!!slot.manual_customer_phone && <Text style={st.manualText}>{slot.manual_customer_phone}</Text>}
                      {!!slot.notes && <Text style={st.manualText}>{slot.notes}</Text>}
                    </View>
                  )}

                  {canEdit ? (
                    <View style={st.slotActions}>
                      <Pressable style={st.actionBtn} onPress={() => openEditSlot(slot)}>
                        <Feather name="edit-2" size={13} color={colors.textSecondary} />
                        <Text style={st.actionBtnText}>Edit</Text>
                      </Pressable>
                      <Pressable style={st.actionBtn} onPress={() => openManualBooking(slot)}>
                        <Feather name="phone" size={13} color={colors.textSecondary} />
                        <Text style={st.actionBtnText}>Offline</Text>
                      </Pressable>
                      <Pressable style={[st.actionBtn, st.dangerAction]} onPress={() => deleteSlot(slot)}>
                        <Feather name="trash-2" size={13} color="#EF4444" />
                        <Text style={st.dangerActionText}>Delete</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Text style={st.lockedHint}>
                      {meta.label} slots are locked to prevent double booking.
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        )}

        <View style={[st.infoCard, shadows.sm]}>
          <Feather name="info" size={16} color="#003A70" />
          <Text style={st.infoText}>
            Only available slots are shown to users and agents. Offline bookings block the same time from app bookings.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  headerSafe: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: colors.divider },
  scroll: { paddingHorizontal: spacing.md, paddingTop: spacing.md },

  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  sectionTitle: { fontSize: typography.sizes.lg, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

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

  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  statPill: {
    flex: 1, backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border, padding: spacing.md,
  },
  statValue: { fontSize: typography.sizes.xl, fontWeight: '800', color: colors.textPrimary },
  statLabel: { fontSize: typography.sizes.xxs, fontWeight: '700', color: colors.textTertiary, textTransform: 'uppercase', marginTop: 2 },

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
  manualBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: radii.chip, backgroundColor: '#FFF7ED',
    borderWidth: 1, borderColor: '#FED7AA',
  },
  addBtnText: { fontSize: 11, fontWeight: '700', color: colors.primary },

  panel: {
    backgroundColor: colors.surface, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    padding: spacing.md, marginBottom: spacing.lg,
  },
  panelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  panelTitle: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  iconBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  addGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  addSlot: {
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radii.chip, backgroundColor: colors.accentLight,
    borderWidth: 1, borderColor: colors.accentSoft,
    flexDirection: 'row', alignItems: 'center', gap: 4,
  },
  addSlotSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  addSlotDisabled: { backgroundColor: colors.background, borderColor: colors.border },
  addSlotText: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.accentDeep },
  addSlotTextSelected: { color: '#FFFFFF' },
  addSlotTextDisabled: { color: colors.textTertiary },
  selectedTimeText: { fontSize: typography.sizes.xs, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
  input: {
    minHeight: 44, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.background, paddingHorizontal: spacing.md, marginBottom: spacing.sm,
    fontSize: typography.sizes.sm, color: colors.textPrimary,
  },
  noteInput: { minHeight: 72, paddingTop: spacing.sm, textAlignVertical: 'top' },
  saveBtn: {
    minHeight: 44, borderRadius: radii.lg, backgroundColor: colors.accent,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
  },
  saveBtnText: { fontSize: typography.sizes.sm, fontWeight: '800', color: colors.primary },
  disabledBtn: { opacity: 0.55 },

  slotsList: { gap: spacing.sm, marginBottom: spacing.lg },
  slotCard: {
    borderRadius: radii.card, borderWidth: 1,
    padding: spacing.md,
  },
  slotTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  slotLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, flex: 1 },
  slotIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  slotInfo: { flex: 1 },
  slotTime: { fontSize: typography.sizes.sm, fontWeight: '800', color: colors.textPrimary },
  slotStatus: { fontSize: typography.sizes.xxs, fontWeight: '700', marginTop: 2 },
  badge: {
    paddingHorizontal: 9, paddingVertical: 4, borderRadius: radii.chip,
    backgroundColor: '#FFFFFF', borderWidth: 1,
  },
  badgeText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  manualDetails: {
    marginTop: spacing.sm, padding: spacing.sm, borderRadius: radii.lg,
    backgroundColor: 'rgba(255,255,255,0.7)', gap: 2,
  },
  manualText: { fontSize: typography.sizes.xs, fontWeight: '600', color: colors.textSecondary },
  slotActions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  actionBtn: {
    flex: 1, minHeight: 36, borderRadius: radii.chip,
    borderWidth: 1, borderColor: colors.border,
    backgroundColor: '#FFFFFF', flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 5,
  },
  actionBtnText: { fontSize: typography.sizes.xxs, fontWeight: '800', color: colors.textSecondary },
  dangerAction: { borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  dangerActionText: { fontSize: typography.sizes.xxs, fontWeight: '800', color: '#EF4444' },
  lockedHint: { marginTop: spacing.sm, fontSize: typography.sizes.xxs, color: colors.textTertiary, fontWeight: '600' },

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

  infoCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
    backgroundColor: '#F0F9FF', borderRadius: radii.card,
    borderWidth: 1, borderColor: '#BAE0FF',
    padding: spacing.md, marginBottom: spacing.lg,
  },
  infoText: { flex: 1, fontSize: typography.sizes.xs, color: '#003A70', lineHeight: 18, fontWeight: '500' },
});
