/**
 * SavedLocationsScreen — Profile sub-screen
 * Manage saved addresses (home, work, favourites).
 * Consistent design tokens & locked header pattern.
 */

import React, { useState } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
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

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface SavedLocation {
  id: string;
  icon: FeatherIconName;
  label: string;
  address: string;
  isDefault?: boolean;
}

const ISLAMABAD_AREAS = [
  'G-13', 'G-11', 'G-10', 'G-9', 'G-8', 'G-7', 'G-6',
  'F-10', 'F-11', 'F-8', 'F-7', 'F-6',
  'I-8', 'I-10', 'I-14', 'I-9',
  'E-11', 'E-7',
  'Blue Area', 'Bahria Town', 'DHA Phase 1', 'DHA Phase 2',
  'Rawalpindi Saddar', 'Satellite Town',
];

export default function SavedLocationsScreen() {
  const router = useRouter();
  const { profile, updateProfile } = useAuthStore();

  const [locations, setLocations] = useState<SavedLocation[]>([
    {
      id: '1',
      icon: 'home',
      label: 'Home',
      address: profile?.area || 'Not set',
      isDefault: true,
    },
    {
      id: '2',
      icon: 'briefcase',
      label: 'Work',
      address: 'Not set',
    },
  ]);

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [areaPickerVisible, setAreaPickerVisible] = useState(false);
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);

  const handleAddLocation = () => {
    if (!newLabel.trim() || !newAddress.trim()) {
      Alert.alert('Error', 'Please enter both a label and address.');
      return;
    }

    if (editingLocationId) {
      setLocations(prev =>
        prev.map(loc =>
          loc.id === editingLocationId
            ? { ...loc, label: newLabel.trim(), address: newAddress.trim() }
            : loc
        )
      );
    } else {
      const newLoc: SavedLocation = {
        id: Date.now().toString(),
        icon: 'map-pin',
        label: newLabel.trim(),
        address: newAddress.trim(),
      };
      setLocations(prev => [...prev, newLoc]);
    }

    setNewLabel('');
    setNewAddress('');
    setEditingLocationId(null);
    setAddModalVisible(false);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Remove Location', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => setLocations(prev => prev.filter(l => l.id !== id)),
      },
    ]);
  };

  const handleSetDefault = (id: string) => {
    const loc = locations.find(l => l.id === id);
    if (loc && loc.address !== 'Not set') {
      setLocations(prev =>
        prev.map(l => ({ ...l, isDefault: l.id === id }))
      );
      updateProfile({ area: loc.address });
    }
  };

  const handleEditLocation = (loc: SavedLocation) => {
    setEditingLocationId(loc.id);
    setNewLabel(loc.label);
    setNewAddress(loc.address === 'Not set' ? '' : loc.address);
    setAddModalVisible(true);
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Saved Locations"
          subtitle={`${locations.length} places`}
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
          <View style={s.activeDot} />
        </View>

        {/* Location Cards */}
        {locations.map((loc) => (
          <View key={loc.id} style={[s.locationCard, shadows.sm]}>
            <View style={s.locRow}>
              <View style={[s.locIcon, loc.isDefault && s.locIconDefault]}>
                <Feather
                  name={loc.icon}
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
              <Pressable
                style={s.locActionBtn}
                onPress={() => handleSetDefault(loc.id)}
              >
                <Feather name="check-circle" size={14} color={colors.textSecondary} />
                <Text style={s.locActionText}>Set Default</Text>
              </Pressable>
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

        {/* Quick area selection */}
        <View style={s.quickSection}>
          <Text style={s.quickTitle}>Quick Add — Islamabad Areas</Text>
          <View style={s.areaChips}>
            {ISLAMABAD_AREAS.slice(0, 12).map(area => (
              <Pressable
                key={area}
                style={[
                  s.areaChip,
                  profile?.area === area && s.areaChipActive,
                ]}
                onPress={() => {
                  updateProfile({ area });
                }}
              >
                <Text style={[
                  s.areaChipText,
                  profile?.area === area && s.areaChipTextActive,
                ]}>
                  {area}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* ══ ADD/EDIT MODAL ═════════════════════════════════════════════ */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={m.overlay}>
          <View style={m.sheet}>
            <View style={m.handle} />
            <Text style={m.title}>
              {editingLocationId ? 'Edit Location' : 'Add New Location'}
            </Text>

            <Text style={m.label}>Label</Text>
            <TextInput
              style={m.input}
              value={newLabel}
              onChangeText={setNewLabel}
              placeholder="e.g. Home, Work, Gym"
              placeholderTextColor={colors.placeholder}
            />

            <Text style={m.label}>Address / Area</Text>
            <TextInput
              style={m.input}
              value={newAddress}
              onChangeText={setNewAddress}
              placeholder="e.g. G-13, Islamabad"
              placeholderTextColor={colors.placeholder}
            />

            {/* Quick area chips inside modal */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={m.chipScroll}>
              <View style={m.chipRow}>
                {ISLAMABAD_AREAS.map(area => (
                  <Pressable
                    key={area}
                    style={[s.areaChip, newAddress === area && s.areaChipActive]}
                    onPress={() => setNewAddress(area)}
                  >
                    <Text style={[s.areaChipText, newAddress === area && s.areaChipTextActive]}>
                      {area}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <View style={m.actions}>
              <Pressable
                style={m.cancelBtn}
                onPress={() => {
                  setAddModalVisible(false);
                  setEditingLocationId(null);
                }}
              >
                <Text style={m.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={m.saveBtn} onPress={handleAddLocation}>
                <Feather name="check" size={16} color={colors.primary} />
                <Text style={m.saveText}>
                  {editingLocationId ? 'Update' : 'Add Location'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, flex: 1 },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: {
    fontSize: 26, fontWeight: '800',
    color: colors.textPrimary, letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: typography.sizes.xs, fontWeight: '600',
    color: colors.textTertiary,
  },
  addBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  /* Scroll */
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

  /* Quick area section */
  quickSection: { marginTop: spacing.md },
  quickTitle: {
    fontSize: typography.sizes.xs, fontWeight: '700',
    color: colors.textTertiary, textTransform: 'uppercase',
    letterSpacing: 0.8, marginBottom: spacing.sm,
  },
  areaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  areaChip: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: radii.chip,
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
  },
  areaChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  areaChipText: {
    fontSize: typography.sizes.xs, fontWeight: '600',
    color: colors.textSecondary,
  },
  areaChipTextActive: {
    color: colors.textOnPrimary,
  },
});

const m = StyleSheet.create({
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
  chipScroll: {
    marginBottom: spacing.lg,
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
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
