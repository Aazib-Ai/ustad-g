/**
 * PersonalInfoScreen — Profile sub-screen
 * Allows user to view & edit personal details (name, phone, email, city, area).
 * Includes profile picture upload via expo-image-picker + Supabase Storage.
 * Uses the same locked header pattern & design tokens as other screens.
 */

import React, { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import LogoImage from '../components/ui/LogoImage';
import LockedHeader from '../components/ui/LockedHeader';
import LocationPickerModal from '../components/ui/LocationPickerModal';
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

const SERVICE_CATEGORIES = [
  { slug: 'ac-technician', label: 'AC Repair', icon: 'snow-outline' as const },
  { slug: 'electrician', label: 'Electrician', icon: 'flash-outline' as const },
  { slug: 'plumber', label: 'Plumber', icon: 'water-outline' as const },
  { slug: 'painter', label: 'Painter', icon: 'color-palette-outline' as const },
  { slug: 'carpenter', label: 'Carpenter', icon: 'hammer-outline' as const },
  { slug: 'cleaner', label: 'Cleaning', icon: 'trash-outline' as const },
  { slug: 'mechanic', label: 'Mechanic', icon: 'build-outline' as const },
];

const SUB_SERVICES: Record<string, string[]> = {
  // Keys MUST match the `slug` column in service_categories table (uses hyphens)
  'ac-technician': ['AC General Service', 'AC Leak Repair', 'AC Gas Refill', 'AC Installation', 'AC Compressor Replacement'],
  'ac_technician': ['AC General Service', 'AC Leak Repair', 'AC Gas Refill', 'AC Installation', 'AC Compressor Replacement'],
  'plumber': ['Tap Repair & Fitting', 'Water Tank Cleaning', 'Leakage Detection', 'Drain Blockage Removal', 'Geyser Installation'],
  'electrician': ['Short Circuit Repair', 'House Wiring', 'Fan Installation', 'Switchboard Repair', 'Appliance Setup'],
  'carpenter': ['Door Repair & Fitting', 'Furniture Repair', 'Cabinet Installation', 'Lock Replacement', 'Wood Polishing'],
  'painter': ['Interior Wall Painting', 'Exterior Wall Painting', 'Door & Window Painting', 'Wall Putty Application', 'Wood Varnish'],
  'cleaner': ['Deep Home Cleaning', 'Sofa & Carpet Cleaning', 'Kitchen Deep Cleaning', 'Bathroom Deep Cleaning', 'Water Tank Cleaning'],
  'gardener': ['Lawn Mowing', 'Plant Pruning & Trimming', 'Soil Fertilization', 'Weeding & Soil Turning', 'Garden Landscaping'],
  'security-guard': ['Event Security Guard', 'Residential Guard', 'Commercial Building Guard', 'Personal Bodyguard'],
  'security_guard': ['Event Security Guard', 'Residential Guard', 'Commercial Building Guard', 'Personal Bodyguard'],
  'driver': ['City Driver', 'Inter-city Driver', 'Personal Chauffeur', 'Valet Driver', 'Heavy Vehicle Driver'],
  'tutor': ['Mathematics Tutoring', 'Science Tutoring', 'English Language', 'Test Preparation', 'Quran Teaching'],
  'beautician': ['Facial Treatment', 'Makeup & Styling', 'Hair Cut & Styling', 'Mehndi / Henna', 'Bridal Makeup'],
  'mechanic': ['Engine Repair', 'Oil & Filter Change', 'Brake Service', 'AC Repair (Vehicle)', 'General Inspection'],
  'other': ['General Maintenance', 'Handyman Services', 'Assembling Services', 'Inspections & Audits'],
};

// Helper: find sub-services by slug OR by name (fallback)
function findSubServices(slug?: string, name?: string): string[] {
  if (slug && SUB_SERVICES[slug]) return SUB_SERVICES[slug];
  // Try replacing hyphens with underscores and vice versa
  if (slug) {
    const altSlug = slug.includes('-') ? slug.replace(/-/g, '_') : slug.replace(/_/g, '-');
    if (SUB_SERVICES[altSlug]) return SUB_SERVICES[altSlug];
  }
  // Fallback: match by category name
  if (name) {
    const normalized = name.toLowerCase().replace(/\s+/g, '-');
    if (SUB_SERVICES[normalized]) return SUB_SERVICES[normalized];
    const normalized2 = name.toLowerCase().replace(/\s+/g, '_');
    if (SUB_SERVICES[normalized2]) return SUB_SERVICES[normalized2];
  }
  return SUB_SERVICES['other'];
}

export default function PersonalInfoScreen() {
  const router = useRouter();
  const { profile, user, updateProfile, isLoading } = useAuthStore();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [city, setCity] = useState(profile?.city || '');
  const [area, setArea] = useState(profile?.area || '');
  const [editing, setEditing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url || null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [providerRecord, setProviderRecord] = useState<any>(null);
  const [selectedSubServices, setSelectedSubServices] = useState<string[]>([]);
  const [availableSubServices, setAvailableSubServices] = useState<string[]>([]);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('');
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [savedLatitude, setSavedLatitude] = useState<number | undefined>(profile?.latitude);
  const [savedLongitude, setSavedLongitude] = useState<number | undefined>(profile?.longitude);

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setPhone(profile?.phone || '');
    setCity(profile?.city || '');
    setArea(profile?.area || '');
    setAvatarUrl(profile?.avatar_url || null);

    if (user?.id && profile?.role === 'provider') {
      supabase
        .from('providers')
        .select('*, service_categories(id, name, slug)')
        .eq('user_id', user.id)
        .single()
        .then(async ({ data }) => {
          if (data) {
            setProviderRecord(data);
            setBusinessName(data.business_name || '');
            
            // Get currently active sub-services
            const { data: servs } = await supabase
              .from('provider_services')
              .select('service_name')
              .eq('provider_id', data.id);
              
            if (servs) {
              setSelectedSubServices(servs.map((s: any) => s.service_name));
            }

            // Get available list based on category slug OR name (robust fallback)
            const catSlug = data.service_categories?.slug;
            const catName = data.service_categories?.name;
            if (catSlug) setSelectedCategorySlug(catSlug);
            const available = findSubServices(catSlug, catName);
            setAvailableSubServices(available);
          }
        });
    }
  }, [profile, user?.id]);

  const handleSave = async () => {
    // 1. Mandatory validations for Location (City, Area) and Skills (if provider)
    if (!city.trim() || !area.trim()) {
      Alert.alert('Validation Error', 'City and Area fields are mandatory. Please specify your location.');
      return;
    }

    if (profile?.role === 'provider' && selectedSubServices.length === 0) {
      Alert.alert('Validation Error', 'You must select at least one skill or sub-service.');
      return;
    }

    // 2. Update profiles table (including coordinates if available)
    const profileUpdate: any = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      city: city.trim(),
      area: area.trim(),
    };
    if (savedLatitude !== undefined) profileUpdate.latitude = savedLatitude;
    if (savedLongitude !== undefined) profileUpdate.longitude = savedLongitude;

    const result = await updateProfile(profileUpdate);

    if (result.error) {
      Alert.alert('Error', result.error);
      return;
    }

    // 3. Update providers table if provider
    if (profile?.role === 'provider' && providerRecord?.id) {
      const providerUpdate: any = {
        business_name: businessName.trim(),
        area: area.trim() || undefined,
        city: city.trim() || undefined,
      };
      if (savedLatitude !== undefined) providerUpdate.latitude = savedLatitude;
      if (savedLongitude !== undefined) providerUpdate.longitude = savedLongitude;

      // Update category_id if changed
      if (selectedCategorySlug) {
        const { data: catRow } = await supabase
          .from('service_categories')
          .select('id')
          .eq('slug', selectedCategorySlug)
          .single();
        if (catRow?.id) providerUpdate.category_id = catRow.id;
      }

      const { error: provErr } = await supabase
        .from('providers')
        .update(providerUpdate)
        .eq('id', providerRecord.id);

      if (provErr) {
        Alert.alert('Warning', `Basic profile updated, but failed to update business profile: ${provErr.message}`);
        return;
      }

      // Update provider_services table
      // First delete existing services
      await supabase
        .from('provider_services')
        .delete()
        .eq('provider_id', providerRecord.id);

      // Insert new ones
      const servicesToInsert = selectedSubServices.map(name => ({
        provider_id: providerRecord.id,
        service_name: name,
        description: `${name} standard professional services in ${area.trim() || 'Lahore'}.`,
        base_price: 1000,
      }));

      const { error: servErr } = await supabase
        .from('provider_services')
        .insert(servicesToInsert);

      if (servErr) {
        Alert.alert('Warning', `Profile updated, but failed to update selected skills: ${servErr.message}`);
        return;
      }
    }

    setEditing(false);
    Alert.alert('Success', 'Profile updated successfully.');
  };

  /**
   * Pick an image from library or camera, upload to Supabase Storage,
   * then update the profile's avatar_url.
   */
  const handlePickAvatar = () => {
    Alert.alert('Profile Photo', 'Choose a source', [
      {
        text: 'Camera',
        onPress: () => pickAndUpload('camera'),
      },
      {
        text: 'Photo Library',
        onPress: () => pickAndUpload('library'),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const pickAndUpload = async (source: 'camera' | 'library') => {
    try {
      // Request permissions
      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Camera access is required to take a photo.');
          return;
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Photo library access is required to choose a photo.');
          return;
        }
      }

      // Launch picker
      const launchFn = source === 'camera'
        ? ImagePicker.launchCameraAsync
        : ImagePicker.launchImageLibraryAsync;

      const result = await launchFn({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      setUploadingAvatar(true);

      // Prepare file for upload
      const fileExt = asset.uri.split('.').pop()?.toLowerCase() || 'jpg';
      const fileName = `${user?.id}/${Date.now()}.${fileExt}`;

      // Read the file as a blob for upload
      const response = await fetch(asset.uri);
      const blob = await response.blob();

      // Convert blob to ArrayBuffer for Supabase upload
      const arrayBuffer = await new Response(blob).arrayBuffer();

      // Upload to Supabase Storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, arrayBuffer, {
          contentType: asset.mimeType || `image/${fileExt}`,
          upsert: true,
        });

      if (uploadError) {
        console.warn('[Avatar] Upload error:', uploadError.message);
        Alert.alert('Upload Failed', uploadError.message);
        setUploadingAvatar(false);
        return;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(uploadData.path);

      const publicUrl = urlData.publicUrl;

      // Update profile with avatar URL
      const updateResult = await updateProfile({ avatar_url: publicUrl });

      if (updateResult.error) {
        Alert.alert('Error', 'Photo uploaded but failed to update profile.');
      } else {
        setAvatarUrl(publicUrl);
        Alert.alert('Success', 'Profile photo updated!');
      }
    } catch (err: any) {
      console.warn('[Avatar] Error:', err);
      Alert.alert('Error', 'Something went wrong while uploading your photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const fields = [
    ...(profile?.role === 'provider' ? [
      { label: 'Business Name', value: businessName, setter: setBusinessName, icon: 'briefcase' as const, placeholder: 'Enter business name' }
    ] : []),
    { label: 'Full Name', value: fullName, setter: setFullName, icon: 'user' as const, placeholder: 'Enter full name' },
    { label: 'Email', value: user?.email || '', setter: null, icon: 'mail' as const, placeholder: '' },
    { label: 'Phone', value: phone, setter: setPhone, icon: 'phone' as const, placeholder: '+92 xxx xxxxxxx', keyboardType: 'phone-pad' as const },
    { label: 'City', value: city, setter: setCity, icon: 'map' as const, placeholder: 'e.g. Lahore' },
    { label: 'Area', value: area, setter: setArea, icon: 'map-pin' as const, placeholder: 'e.g. Gulberg' },
  ];

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Personal Info"
          subtitle="Manage your details"
          showBack={true}
          rightElement={
            <Pressable
              style={[s.editToggle, editing && s.editToggleActive]}
              onPress={() => setEditing(!editing)}
            >
              <Feather name={editing ? 'x' : 'edit-2'} size={16} color={editing ? colors.error : colors.textSecondary} />
            </Pressable>
          }
        />
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar Section */}
          <View style={s.avatarSection}>
            <Pressable style={s.avatarWrap} onPress={handlePickAvatar} disabled={uploadingAvatar}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={s.avatarImage} />
              ) : (
                <View style={s.avatarLarge}>
                  <Text style={s.avatarText}>
                    {(fullName || 'U').charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              {/* Camera overlay button */}
              <View style={s.cameraBtn}>
                {uploadingAvatar ? (
                  <ActivityIndicator size={14} color="#FFFFFF" />
                ) : (
                  <Feather name="camera" size={14} color="#FFFFFF" />
                )}
              </View>
            </Pressable>
            <Text style={s.avatarName}>{fullName || 'User'}</Text>
            <Text style={s.avatarHint}>Tap photo to change</Text>
            {profile?.role && (
              <View style={s.roleBadge}>
                <Feather
                  name={profile.role === 'provider' ? 'briefcase' : 'user'}
                  size={11}
                  color={colors.accentDeep}
                />
                <Text style={s.roleText}>
                  {profile.role === 'provider' ? 'Service Provider' : 'Customer'}
                </Text>
              </View>
            )}
          </View>

          {/* Fields */}
          <View style={[s.fieldsCard, shadows.sm]}>
            {fields.map((field, idx) => (
              <View
                key={field.label}
                style={[s.fieldRow, idx < fields.length - 1 && s.fieldDivider]}
              >
                <View style={s.fieldIcon}>
                  <Feather name={field.icon} size={16} color={colors.accent} />
                </View>
                <View style={s.fieldContent}>
                  <Text style={s.fieldLabel}>{field.label}</Text>
                  {editing && field.setter ? (
                    <TextInput
                      style={s.fieldInput}
                      value={field.value}
                      onChangeText={field.setter}
                      placeholder={field.placeholder}
                      placeholderTextColor={colors.placeholder}
                      keyboardType={field.keyboardType || 'default'}
                    />
                  ) : (
                    <Text style={s.fieldValue}>
                      {field.value || '—'}
                    </Text>
                  )}
                </View>
                {!field.setter && (
                  <View style={s.lockedBadge}>
                    <Feather name="lock" size={11} color={colors.textTertiary} />
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* Primary Service Category */}
          {profile?.role === 'provider' && (
            <View style={[s.categoryCard, shadows.sm]}>
              <View style={s.skillsHeader}>
                <Feather name="briefcase" size={16} color={colors.accentDeep} />
                <Text style={s.skillsTitle}>Primary Service Category</Text>
              </View>
              <Text style={s.skillsSubtitle}>
                {editing
                  ? 'Tap to change your main service category. Sub-services will update.'
                  : 'Your main skill shown on your public profile.'}
              </Text>
              <Pressable
                style={[s.categorySelector, editing && s.categorySelectorEditable]}
                onPress={() => { if (editing) setShowCategoryPicker(true); }}
                disabled={!editing}
              >
                <View style={s.categorySelectorIcon}>
                  <Ionicons
                    name={(SERVICE_CATEGORIES.find(c => c.slug === selectedCategorySlug)?.icon || 'construct-outline') as any}
                    size={20}
                    color={colors.accent}
                  />
                </View>
                <Text style={s.categorySelectorText}>
                  {SERVICE_CATEGORIES.find(c => c.slug === selectedCategorySlug)?.label || 'Select Category'}
                </Text>
                {editing && <Feather name="chevron-down" size={16} color={colors.textTertiary} />}
              </Pressable>
            </View>
          )}

          {/* Provider Skills/Sub-services Section */}
          {profile?.role === 'provider' && (
            <View style={[s.skillsCard, shadows.sm]}>
              <View style={s.skillsHeader}>
                <Feather name="award" size={16} color={colors.accentDeep} />
                <Text style={s.skillsTitle}>Offered Sub-Services & Skills</Text>
              </View>
              <Text style={s.skillsSubtitle}>
                {editing 
                  ? 'Select the specific tasks and services you provide. At least one must be selected.' 
                  : 'Tasks and services currently listed on your public profile.'}
              </Text>
              
              {editing ? (
                <View style={s.skillsCheckboxGrid}>
                  {availableSubServices.map((svc) => {
                    const isSelected = selectedSubServices.includes(svc);
                    return (
                      <Pressable
                        key={svc}
                        style={[s.checkboxItem, isSelected && s.checkboxItemActive]}
                        onPress={() => {
                          if (isSelected) {
                            setSelectedSubServices(selectedSubServices.filter(s => s !== svc));
                          } else {
                            setSelectedSubServices([...selectedSubServices, svc]);
                          }
                        }}
                      >
                        <View style={[s.checkbox, isSelected && s.checkboxActive]}>
                          {isSelected && <Feather name="check" size={12} color="#FFFFFF" />}
                        </View>
                        <Text style={[s.checkboxText, isSelected && s.checkboxTextActive]}>{svc}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <View style={s.skillsGrid}>
                  {selectedSubServices.length > 0 ? (
                    selectedSubServices.map((svc, i) => (
                      <View key={i} style={s.skillChip}>
                        <Text style={s.skillChipText}>{svc}</Text>
                      </View>
                    ))
                  ) : (
                    <Text style={s.noSkillsText}>No sub-services selected yet.</Text>
                  )}
                </View>
              )}
            </View>
          )}

          {/* Service Location (Map Picker) */}
          {profile?.role === 'provider' && (
            <View style={[s.locationCard, shadows.sm]}>
              <View style={s.locationHeader}>
                <Feather name="map-pin" size={16} color={colors.accentDeep} />
                <Text style={s.locationTitle}>Service Location</Text>
              </View>
              <Text style={s.locationSubtitle}>
                Set your primary service area on the map so customers can find you.
              </Text>
              <View style={s.locationDisplay}>
                <View style={s.locationDisplayIcon}>
                  <Feather name="navigation" size={16} color={colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.locationDisplayArea}>{area || 'Not set'}</Text>
                  <Text style={s.locationDisplayCity}>{city || 'Lahore'}</Text>
                </View>
                {savedLatitude && savedLongitude && (
                  <View style={s.coordsBadge}>
                    <Text style={s.coordsText}>📍 GPS Set</Text>
                  </View>
                )}
              </View>
              {editing && (
                <Pressable
                  style={s.mapPickerBtn}
                  onPress={() => setShowMapPicker(true)}
                >
                  <Feather name="map" size={16} color={colors.accent} />
                  <Text style={s.mapPickerBtnText}>Select on Map</Text>
                  <Feather name="chevron-right" size={16} color={colors.textTertiary} />
                </Pressable>
              )}
            </View>
          )}

          {/* Save Button */}
          {editing && (
            <Pressable
              style={({ pressed }) => [s.saveBtn, pressed && s.saveBtnPressed]}
              onPress={handleSave}
              disabled={isLoading}
            >
              <Feather name="check" size={18} color={colors.primary} />
              <Text style={s.saveBtnText}>
                {isLoading ? 'Saving…' : 'Save Changes'}
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Google Maps Location Picker Modal */}
      <LocationPickerModal
        visible={showMapPicker}
        onClose={() => setShowMapPicker(false)}
        initialLatitude={savedLatitude || profile?.latitude}
        initialLongitude={savedLongitude || profile?.longitude}
        initialArea={area || profile?.area}
        onSave={({ latitude, longitude, area: newArea, city: newCity }) => {
          setSavedLatitude(latitude);
          setSavedLongitude(longitude);
          setArea(newArea);
          if (newCity) setCity(newCity);
          setShowMapPicker(false);
        }}
      />

      {/* Category Picker Modal */}
      <Modal
        visible={showCategoryPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryPicker(false)}
      >
        <View style={catModal.overlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setShowCategoryPicker(false)} />
          <View style={catModal.sheet}>
            <View style={catModal.handle} />
            <Text style={catModal.title}>Select Primary Category</Text>
            <Text style={catModal.subtitle}>
              Choose the main service you provide. Your skill options will update accordingly.
            </Text>
            <FlatList
              data={SERVICE_CATEGORIES}
              keyExtractor={(item) => item.slug}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 20 }}
              renderItem={({ item }) => {
                const isActive = item.slug === selectedCategorySlug;
                return (
                  <Pressable
                    style={[catModal.option, isActive && catModal.optionActive]}
                    onPress={() => {
                      setSelectedCategorySlug(item.slug);
                      const newSubs = findSubServices(item.slug, item.label);
                      setAvailableSubServices(newSubs);
                      setSelectedSubServices([]);
                      setShowCategoryPicker(false);
                    }}
                  >
                    <View style={[catModal.optionIcon, isActive && catModal.optionIconActive]}>
                      <Ionicons
                        name={item.icon as any}
                        size={22}
                        color={isActive ? colors.accent : colors.textSecondary}
                      />
                    </View>
                    <Text style={[catModal.optionLabel, isActive && catModal.optionLabelActive]}>
                      {item.label}
                    </Text>
                    {isActive && <Feather name="check-circle" size={18} color={colors.accent} />}
                  </Pressable>
                );
              }}
            />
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
    backgroundColor: '#FFFFFF',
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
  editToggle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  editToggleActive: {
    backgroundColor: colors.errorLight,
    borderColor: colors.errorBorder,
  },

  /* Scroll */
  scroll: { paddingTop: spacing.lg },

  /* Avatar */
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: spacing.ms,
  },
  avatarLarge: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#F5A900',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  avatarImage: {
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 3,
    borderColor: colors.accent,
  },
  avatarText: { fontSize: 38, fontWeight: '800', color: colors.primary },
  cameraBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  avatarName: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, marginBottom: 2,
  },
  avatarHint: {
    fontSize: typography.sizes.xxs, fontWeight: '500',
    color: colors.textTertiary, marginBottom: 6,
  },
  roleBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.accentLight,
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: radii.chip,
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  roleText: {
    fontSize: typography.sizes.xxs, fontWeight: '700',
    color: colors.accentDeep,
  },

  /* Fields Card */
  fieldsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.md,
    overflow: 'hidden',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    minHeight: 64,
  },
  fieldDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  fieldIcon: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
    flexShrink: 0,
  },
  fieldContent: { flex: 1 },
  fieldLabel: {
    fontSize: typography.sizes.xxs, fontWeight: '700',
    color: colors.textTertiary, marginBottom: 2,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  fieldValue: {
    fontSize: typography.sizes.sm, fontWeight: '600',
    color: colors.textPrimary,
  },
  fieldInput: {
    fontSize: typography.sizes.sm, fontWeight: '600',
    color: colors.textPrimary,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.accent,
    paddingVertical: 2,
    paddingHorizontal: 0,
    marginTop: 1,
  },
  lockedBadge: {
    width: 26, height: 26, borderRadius: 8,
    backgroundColor: colors.background,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },

  /* Save button */
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    marginHorizontal: spacing.md,
    marginTop: spacing.lg,
    paddingVertical: 16,
    borderRadius: radii.button,
    shadowColor: '#F5A900',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  saveBtnPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  saveBtnText: {
    fontSize: typography.sizes.md, fontWeight: '800',
    color: colors.primary,
  },

  /* Skills Section */
  skillsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  skillsHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  skillsTitle: { fontSize: typography.sizes.sm, fontWeight: '800', color: colors.textPrimary },
  skillsSubtitle: { fontSize: typography.sizes.xxs, color: colors.textTertiary, marginBottom: spacing.md, lineHeight: 14 },
  skillsCheckboxGrid: { flexDirection: 'column', gap: 8 },
  checkboxItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radii.card, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background },
  checkboxItemActive: { borderColor: colors.accentSoft, backgroundColor: colors.accentLight },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: colors.textTertiary, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  checkboxActive: { borderColor: colors.accent, backgroundColor: colors.accent },
  checkboxText: { fontSize: typography.sizes.sm, fontWeight: '600', color: colors.textSecondary },
  checkboxTextActive: { color: colors.textPrimary, fontWeight: '700' },
  skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skillChip: { backgroundColor: colors.accentLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.chip, borderWidth: 1, borderColor: colors.accentSoft },
  skillChipText: { fontSize: 11, fontWeight: '700', color: colors.accentDeep },
  noSkillsText: { fontSize: typography.sizes.xs, color: colors.textTertiary, fontStyle: 'italic' },

  /* Service Location */
  locationCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  locationHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  locationTitle: { fontSize: typography.sizes.sm, fontWeight: '800', color: colors.textPrimary },
  locationSubtitle: { fontSize: typography.sizes.xxs, color: colors.textTertiary, marginBottom: spacing.ms, lineHeight: 14 },
  locationDisplay: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.background, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    padding: 12, marginBottom: spacing.sm,
  },
  locationDisplayIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  locationDisplayArea: { fontSize: typography.sizes.sm, fontWeight: '700', color: colors.textPrimary },
  locationDisplayCity: { fontSize: typography.sizes.xxs, fontWeight: '500', color: colors.textTertiary, marginTop: 1 },
  coordsBadge: {
    backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: radii.chip, borderWidth: 1, borderColor: '#C8E6C9',
  },
  coordsText: { fontSize: 10, fontWeight: '700', color: '#2E7D32' },
  mapPickerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.accentLight,
    borderWidth: 1, borderColor: colors.accentSoft,
    borderRadius: radii.card, padding: 14,
  },
  mapPickerBtnText: { flex: 1, fontSize: typography.sizes.sm, fontWeight: '700', color: colors.accentDeep },

  /* Category Selector */
  categoryCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
  },
  categorySelector: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: colors.background, borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    padding: 12,
  },
  categorySelectorEditable: {
    borderColor: colors.accentSoft,
    borderStyle: 'dashed',
  },
  categorySelectorIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },
  categorySelectorText: { flex: 1, fontSize: typography.sizes.md, fontWeight: '700', color: colors.textPrimary },
});

const catModal = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.modal,
    borderTopRightRadius: radii.modal,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    maxHeight: '70%',
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, marginBottom: 4,
  },
  subtitle: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textTertiary, marginBottom: spacing.md,
    lineHeight: 18,
  },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 14, paddingHorizontal: 14,
    borderRadius: radii.card,
    borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.background,
    marginBottom: 8,
  },
  optionActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentLight,
  },
  optionIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  optionIconActive: {
    backgroundColor: '#FFFFFF',
    borderColor: colors.accent,
  },
  optionLabel: {
    flex: 1, fontSize: typography.sizes.md, fontWeight: '600',
    color: colors.textPrimary,
  },
  optionLabelActive: { fontWeight: '800', color: colors.accentDeep },
});
