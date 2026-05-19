/**
 * SavedLocationsScreen — Fully dynamic, persisted to Supabase
 * All locations stored in profiles.saved_locations (JSONB)
 * No hardcoded entries — everything loads from DB
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import LocationPickerModal from '../components/ui/LocationPickerModal';
import { useAuthStore } from '../store/authStore';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface SavedLocation {
  id: string;
  icon: FeatherIconName;
  label: string;
  address: string;
  isDefault?: boolean;
  latitude?: number;
  longitude?: number;
}

export default function SavedLocationsScreen() {
  const { profile, updateProfile } = useAuthStore();
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // ── Load locations from profile ──
  const [locations, setLocations] = useState<SavedLocation[]>([]);

  useEffect(() => {
    // Load saved locations from profile's JSONB field
    const saved = profile?.saved_locations;
    if (Array.isArray(saved) && saved.length > 0) {
      setLocations(saved as SavedLocation[]);
    } else {
      setLocations([]);
    }
  }, [profile?.saved_locations]);

  // ── Persist to Supabase ──
  const persistLocations = useCallback(async (newLocations: SavedLocation[]) => {
    setIsSaving(true);
    try {
      await updateProfile({ saved_locations: newLocations });
    } catch (e) {
      console.warn('Failed to save locations:', e);
    } finally {
      setIsSaving(false);
    }
  }, [updateProfile]);

  // ── Add/Edit Modal state ──
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);
  const [mapPickerForModal, setMapPickerForModal] = useState(false);

  const handleAddLocation = async () => {
    if (!newLabel.trim() || !newAddress.trim()) {
      Alert.alert('Error', 'Please enter both a label and address.');
      return;
    }

    let updated: SavedLocation[];

    if (editingLocationId) {
      updated = locations.map(loc =>
        loc.id === editingLocationId
          ? { ...loc, label: newLabel.trim(), address: newAddress.trim() }
          : loc
      );
    } else {
      const newLoc: SavedLocation = {
        id: Date.now().toString(),
        icon: getIconForLabel(newLabel.trim()),
        label: newLabel.trim(),
        address: newAddress.trim(),
        isDefault: locations.length === 0, // first one is default
      };
      updated = [...locations, newLoc];
    }

    setLocations(updated);
    await persistLocations(updated);

    setNewLabel('');
    setNewAddress('');
    setEditingLocationId(null);
    setAddModalVisible(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Remove Location', 'Are you sure you want to remove this location?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          const updated = locations.filter(l => l.id !== id);
          // If deleted the default, set the first remaining as default
          if (updated.length > 0 && !updated.some(l => l.isDefault)) {
            updated[0].isDefault = true;
          }
          setLocations(updated);
          await persistLocations(updated);
        },
      },
    ]);
  };

  const handleSetDefault = async (id: string) => {
    const loc = locations.find(l => l.id === id);
    if (!loc || loc.address === 'Not set') return;

    const updated = locations.map(l => ({ ...l, isDefault: l.id === id }));
    setLocations(updated);

    // Also update the profile's main area
    await updateProfile({
      area: loc.address,
      saved_locations: updated,
      ...(loc.latitude ? { latitude: loc.latitude } : {}),
      ...(loc.longitude ? { longitude: loc.longitude } : {}),
    });
  };

  const handleEditLocation = (loc: SavedLocation) => {
    setEditingLocationId(loc.id);
    setNewLabel(loc.label);
    setNewAddress(loc.address);
    setAddModalVisible(true);
  };

  // Auto-pick icon based on label
  const getIconForLabel = (label: string): FeatherIconName => {
    const l = label.toLowerCase();
    if (l.includes('home')) return 'home';
    if (l.includes('work') || l.includes('office')) return 'briefcase';
    if (l.includes('gym') || l.includes('fitness')) return 'activity';
    if (l.includes('school') || l.includes('uni')) return 'book';
    if (l.includes('park')) return 'sun';
    return 'map-pin';
  };

  const defaultLoc = locations.find(l => l.isDefault);

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Saved Locations"
          subtitle={`${locations.length} ${locations.length === 1 ? 'place' : 'places'}`}
          showBack={true}
          rightElement={
            <Pressable
              style={s.addBtn}
              onPress={() => {
                setEditingLocationId(null);
                setNewLabel('');
                setNewAddress('');
                setAddModalVisible(true);
              }}
            >
              <Feather name="plus" size={20} color={colors.accent} />
            </Pressable>
          }
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Current area banner */}
        <View style={[s.currentBanner, shadows.sm]}>
          <View style={s.currentIcon}>
            <Feather name="navigation" size={18} color={colors.accent} />
          </View>
          <View style={s.currentInfo}>
            <Text style={s.currentLabel}>Current Area</Text>
            <Text style={s.currentAddress}>{profile?.area || 'Not set'}</Text>
          </View>
          {isSaving ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <View style={s.activeDot} />
          )}
        </View>

        {/* Empty state */}
        {locations.length === 0 && (
          <View style={[s.emptyCard, shadows.sm]}>
            <View style={s.emptyIcon}>
              <Feather name="map-pin" size={32} color={colors.accent} />
            </View>
            <Text style={s.emptyTitle}>No Saved Locations</Text>
            <Text style={s.emptySub}>
              Add your frequently visited places for quick access
            </Text>
            <Pressable
              style={s.emptyAddBtn}
              onPress={() => {
                setEditingLocationId(null);
                setNewLabel('');
                setNewAddress('');
                setAddModalVisible(true);
              }}
            >
              <Feather name="plus" size={16} color="#FFF" />
              <Text style={s.emptyAddText}>Add Location</Text>
            </Pressable>
          </View>
        )}

        {/* Location Cards */}
        {locations.map((loc) => (
          <View key={loc.id} style={[s.locationCard, shadows.sm]}>
            <View style={s.locRow}>
              <View style={[s.locIcon, loc.isDefault && s.locIconDefault]}>
                <Feather
                  name={loc.icon as FeatherIconName}
                  size={18}
                  color={loc.isDefault ? colors.accent : colors.textSecondary}
                />
              </View>
              <View style={s.locInfo}>
                <View style={s.locLabelRow}>
                  <Text style={s.locLabel}>{loc.label}</Text>
                  {loc.isDefault && (
                    <View style={s.defaultBadge}>
                      <Text style={s.defaultText}>DEFAULT</Text>
                    </View>
                  )}
                </View>
                <Text style={s.locAddress}>{loc.address}</Text>
              </View>
            </View>
            <View style={s.locActions}>
              {!loc.isDefault && (
                <Pressable
                  style={s.locActionBtn}
                  onPress={() => handleSetDefault(loc.id)}
                >
                  <Feather name="check-circle" size={14} color={colors.textSecondary} />
                  <Text style={s.locActionText}>Set Default</Text>
                </Pressable>
              )}
              <Pressable
                style={s.locActionBtn}
                onPress={() => handleEditLocation(loc)}
              >
                <Feather name="edit-2" size={14} color={colors.textSecondary} />
                <Text style={s.locActionText}>Edit</Text>
              </Pressable>
              <Pressable
                style={s.locActionBtn}
                onPress={() => handleDelete(loc.id)}
              >
                <Feather name="trash-2" size={14} color={colors.error} />
                <Text style={[s.locActionText, { color: colors.error }]}>Remove</Text>
              </Pressable>
            </View>
          </View>
        ))}

        {/* Pick from Map button */}
        {locations.length > 0 && (
          <Pressable
            style={[s.mapPickBtn, shadows.sm]}
            onPress={() => setShowMapPicker(true)}
          >
            <View style={s.mapPickIcon}>
              <Feather name="map" size={20} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.mapPickTitle}>📍 Add from Map</Text>
              <Text style={s.mapPickSub}>Search or tap to pick a new location</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.textTertiary} />
          </Pressable>
        )}
      </ScrollView>

      {/* ══ ADD/EDIT MODAL ═══════════════════════════════════════════ */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={modal.overlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setAddModalVisible(false)} />
          <View style={modal.sheet}>
            <View style={modal.handle} />
            <Text style={modal.title}>
              {editingLocationId ? 'Edit Location' : 'Add New Location'}
            </Text>

            <Text style={modal.label}>Label</Text>
            <TextInput
              style={modal.input}
              value={newLabel}
              onChangeText={setNewLabel}
              placeholder="e.g. Home, Work, Gym"
              placeholderTextColor={colors.placeholder}
            />

            <Text style={modal.label}>Address / Area</Text>
            <TextInput
              style={modal.input}
              value={newAddress}
              onChangeText={setNewAddress}
              placeholder="Type address or pick from map"
              placeholderTextColor={colors.placeholder}
            />

            {/* Pick from map */}
            <Pressable
              style={modal.mapBtn}
              onPress={() => {
                setAddModalVisible(false);
                setMapPickerForModal(true);
                setShowMapPicker(true);
              }}
            >
              <Feather name="map" size={14} color={colors.accent} />
              <Text style={modal.mapBtnText}>📍 Pick from Map</Text>
            </Pressable>

            <View style={modal.actions}>
              <Pressable
                style={modal.cancelBtn}
                onPress={() => {
                  setAddModalVisible(false);
                  setEditingLocationId(null);
                }}
              >
                <Text style={modal.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={modal.saveBtn} onPress={handleAddLocation}>
                <Feather name="check" size={16} color={colors.primary} />
                <Text style={modal.saveText}>
                  {editingLocationId ? 'Update' : 'Add Location'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Map Picker ── */}
      <LocationPickerModal
        visible={showMapPicker}
        onClose={() => {
          setShowMapPicker(false);
          setMapPickerForModal(false);
        }}
        initialLatitude={profile?.latitude}
        initialLongitude={profile?.longitude}
        initialArea={profile?.area}
        onSave={async ({ latitude, longitude, area, city }) => {
          // Update profile main location
          await updateProfile({ latitude, longitude, area, city: city || profile?.city });
          setShowMapPicker(false);

          if (mapPickerForModal) {
            // If opened from modal, fill the address field and reopen modal
            setNewAddress(area);
            setMapPickerForModal(false);
            setAddModalVisible(true);
          } else {
            // Direct add: create a new saved location entry
            const newLoc: SavedLocation = {
              id: Date.now().toString(),
              icon: 'map-pin',
              label: area || 'Map Location',
              address: area,
              isDefault: locations.length === 0,
              latitude,
              longitude,
            };
            const updated = [...locations, newLoc];
            setLocations(updated);
            await persistLocations(updated);
          }
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  headerSafe: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  addBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  scroll: { paddingTop: spacing.md, paddingHorizontal: spacing.md },

  /* Current banner */
  currentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.accentSoft,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  currentIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
  },
  currentInfo: { flex: 1 },
  currentLabel: {
    fontSize: typography.sizes.xxs, fontWeight: '700',
    color: colors.accentDeep, textTransform: 'uppercase',
    letterSpacing: 0.6, marginBottom: 2,
  },
  currentAddress: {
    fontSize: typography.sizes.md, fontWeight: '700',
    color: colors.textPrimary,
  },
  activeDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: colors.success,
    shadowColor: colors.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },

  /* Empty state */
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
    borderWidth: 1.5, borderColor: colors.accentSoft,
  },
  emptyTitle: {
    fontSize: 17, fontWeight: '800',
    color: colors.textPrimary, marginBottom: 6,
  },
  emptySub: {
    fontSize: 13, fontWeight: '500',
    color: colors.textSecondary, textAlign: 'center',
    lineHeight: 20, marginBottom: spacing.lg,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
  },
  emptyAddText: {
    fontSize: 15, fontWeight: '700', color: '#FFF',
  },

  /* Location Cards */
  locationCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.ms,
  },
  locRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    marginBottom: spacing.ms,
  },
  locIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
    flexShrink: 0,
  },
  locIconDefault: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accentSoft,
  },
  locInfo: { flex: 1 },
  locLabelRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  locLabel: {
    fontSize: typography.sizes.sm, fontWeight: '700',
    color: colors.textPrimary,
  },
  defaultBadge: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: radii.chip,
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  defaultText: {
    fontSize: 9, fontWeight: '800',
    color: colors.accentDeep, letterSpacing: 0.5,
  },
  locAddress: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textSecondary, marginTop: 2,
  },
  locActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: spacing.sm,
  },
  locActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radii.chip,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locActionText: {
    fontSize: typography.sizes.xxs, fontWeight: '600',
    color: colors.textSecondary,
  },

  /* Map pick button */
  mapPickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.sm,
  },
  mapPickIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
  },
  mapPickTitle: {
    fontSize: 15, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 2,
  },
  mapPickSub: {
    fontSize: 12, fontWeight: '500',
    color: colors.textSecondary,
  },
});

const modal = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.modal,
    borderTopRightRadius: radii.modal,
    padding: spacing.lg,
    maxHeight: '85%',
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.sizes.xs, fontWeight: '700',
    color: colors.textTertiary, textTransform: 'uppercase',
    letterSpacing: 0.5, marginBottom: 6,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    minHeight: 50,
  },
  mapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accentLight,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.chip,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignSelf: 'flex-start',
    marginBottom: spacing.lg,
  },
  mapBtnText: {
    fontSize: 13, fontWeight: '800',
    color: colors.accentDeep,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: radii.button,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: typography.sizes.sm, fontWeight: '700',
    color: colors.textSecondary,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: radii.button,
    backgroundColor: colors.accent,
  },
  saveText: {
    fontSize: typography.sizes.sm, fontWeight: '800',
    color: colors.primary,
  },
});
