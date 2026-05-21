/**
 * apps/mobile/src/screens/ProfileSetupScreen.tsx
 *
 * Premium role-aware profile setup and onboarding wizard.
 * Provides a simple 1-step form for customers and a premium 4-step setup wizard for providers.
 * Modern 2026 Layout conforming to AGENTS.md rules.
 */

import React, { useState, useEffect } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  colors,
  radii,
  spacing,
  typography,
  shadows,
  buttonStyles,
} from '../theme';
import { useAuthStore } from '../store/authStore';
import { supabase } from '../lib/supabase';
import type { UserRole } from '../services/profile';
import LogoImage from '../components/ui/LogoImage';

// ─── Service categories constant ───────────────────────────────────
const SERVICE_CATEGORIES = [
  { id: 'ac-technician', label: 'AC Technician', icon: 'snow-outline' },
  { id: 'plumber', label: 'Plumber', icon: 'water-outline' },
  { id: 'electrician', label: 'Electrician', icon: 'flash-outline' },
  { id: 'carpenter', label: 'Carpenter', icon: 'hammer-outline' },
  { id: 'painter', label: 'Painter', icon: 'color-palette-outline' },
  { id: 'cleaner', label: 'Cleaner', icon: 'trash-outline' },
  { id: 'tutor', label: 'Tutor', icon: 'book-outline' },
  { id: 'beautician', label: 'Beautician', icon: 'sparkles-outline' },
  { id: 'mechanic', label: 'Mechanic', icon: 'build-outline' },
  { id: 'gardener', label: 'Gardener', icon: 'leaf-outline' },
  { id: 'security-guard', label: 'Security Guard', icon: 'shield-checkmark-outline' },
  { id: 'driver', label: 'Driver', icon: 'car-outline' },
  { id: 'other', label: 'Other', icon: 'construct-outline' },
];

const SUB_SERVICES: Record<string, string[]> = {
  'ac-technician': ['AC General Service', 'AC Leak Repair', 'AC Gas Refill', 'AC Installation', 'AC Compressor Replacement'],
  'plumber': ['Tap Repair & Fitting', 'Water Tank Cleaning', 'Leakage Detection', 'Drain Blockage Removal', 'Geyser Installation'],
  'electrician': ['Short Circuit Repair', 'House Wiring', 'Fan Installation', 'Switchboard Repair', 'Appliance Setup'],
  'carpenter': ['Door Repair & Fitting', 'Furniture Repair', 'Cabinet Installation', 'Lock Replacement', 'Wood Polishing'],
  'painter': ['Interior Wall Painting', 'Exterior Wall Painting', 'Door & Window Painting', 'Wall Putty Application', 'Wood Varnish'],
  'cleaner': ['Deep Home Cleaning', 'Sofa & Carpet Cleaning', 'Kitchen Deep Cleaning', 'Bathroom Deep Cleaning', 'Water Tank Cleaning'],
  'tutor': ['Mathematics Tutoring', 'Science Tutoring', 'English Language', 'Test Preparation', 'Quran Teaching'],
  'beautician': ['Facial Treatment', 'Makeup & Styling', 'Hair Cut & Styling', 'Mehndi / Henna', 'Bridal Makeup'],
  'mechanic': ['Engine Repair', 'Oil & Filter Change', 'Brake Service', 'AC Repair (Vehicle)', 'General Inspection'],
  'gardener': ['Lawn Mowing', 'Plant Pruning & Trimming', 'Soil Fertilization', 'Weeding & Soil Turning', 'Garden Landscaping'],
  'security-guard': ['Event Security Guard', 'Residential Guard', 'Commercial Building Guard', 'Personal Bodyguard'],
  'driver': ['City Driver', 'Inter-city Driver', 'Personal Chauffeur', 'Valet Driver', 'Heavy Vehicle Driver'],
  'other': ['General Maintenance', 'Handyman Services', 'Assembling Services', 'Inspections & Audits'],
};

const QUICK_PRESETS = [
  { label: 'Morning', slots: [
    { start: '08:00', end: '09:00' },
    { start: '09:00', end: '10:00' },
    { start: '10:00', end: '11:00' },
    { start: '11:00', end: '12:00' },
  ]},
  { label: 'Afternoon', slots: [
    { start: '12:00', end: '13:00' },
    { start: '13:00', end: '14:00' },
    { start: '14:00', end: '15:00' },
    { start: '15:00', end: '16:00' },
  ]},
  { label: 'Evening', slots: [
    { start: '16:00', end: '17:00' },
    { start: '17:00', end: '18:00' },
    { start: '18:00', end: '19:00' },
    { start: '19:00', end: '20:00' },
  ]},
  { label: 'Full Day', slots: [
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

const TIME_OPTIONS = Array.from({ length: 14 }, (_, i) => {
  const hour = 7 + i; // 7 AM to 8 PM starting
  const start = `${String(hour).padStart(2, '0')}:00`;
  const end = `${String(hour + 1).padStart(2, '0')}:00`;
  return { start, end };
});

const FALLBACK_AREAS = ['G-13', 'G-11', 'F-11', 'E-11', 'I-8', 'G-8', 'D-12', 'F-6', 'H-13'];

// ─── Helpers ───────────────────────────────────────────────────────
function getNextDays(count: number): string[] {
  const days: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
}

function getDateLabel(dateStr: string): string {
  if (!dateStr) return '';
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

interface ProfileSetupScreenProps {
  onProfileComplete: () => void;
  role?: UserRole;
}

export default function ProfileSetupScreen({
  onProfileComplete,
  role: initialRole = 'customer',
}: ProfileSetupScreenProps) {
  const role = initialRole;
  const isProvider = role === 'provider';

  // ─── Common States ────────────────────────────────────────────────
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Islamabad');
  const [selectedArea, setSelectedArea] = useState<string | null>(null);

  // ─── Provider-Only States ─────────────────────────────────────────
  const [currentStep, setCurrentStep] = useState(1);
  const [address, setAddress] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [priceMin, setPriceMin] = useState('1000');
  const [priceMax, setPriceMax] = useState('5000');

  // Step 3 Subservices Checked states & prices map
  const [selectedSubServices, setSelectedSubServices] = useState<string[]>([]);
  const [subServicePrices, setSubServicePrices] = useState<Record<string, string>>({});

  // Step 4 Availability state maps (dateStr -> {start, end}[])
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [availability, setAvailability] = useState<Record<string, { start: string; end: string }[]>>({});

  // ─── UI & Error States ───────────────────────────────────────────
  const [localError, setLocalError] = useState<string | null>(null);
  const [fullNameError, setFullNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [businessNameError, setBusinessNameError] = useState<string | null>(null);
  const [areaError, setAreaError] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const { user, profile, createProfile, checkProviderSetup, isLoading, error, clearError } = useAuthStore();

  const [dynamicAreas, setDynamicAreas] = useState<string[]>([]);
  const [categories, setCategories] = useState<{ id: string; slug: string; label: string; icon: string }[]>([]);

  const next5Days = getNextDays(5);

  // ─── Load Initial Profile Data ──────────────────────────────────
  useEffect(() => {
    if (profile) {
      if (profile.full_name && !fullName) setFullName(profile.full_name);
      if (profile.phone && !phone) setPhone(profile.phone);
      if (profile.city && city === 'Islamabad') setCity(profile.city);
      if (profile.area && !selectedArea) setSelectedArea(profile.area);
    }
  }, [profile]);

  // ─── Fetch Categories & Areas ───────────────────────────────────
  useEffect(() => {
    const fetchAreas = async () => {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('area')
          .not('area', 'is', null);
        if (data) {
          const unique = [...new Set(data.map((p: any) => p.area).filter(Boolean))] as string[];
          setDynamicAreas(unique.sort().slice(0, 10));
        }
      } catch (e) {
        console.warn('[ProfileSetup] Area fetch failed:', e);
      }
    };

    const fetchCategories = async () => {
      try {
        const { data } = await supabase
          .from('service_categories')
          .select('id, slug, name')
          .eq('is_active', true);
        if (data && data.length > 0) {
          const mapped = data.map((cat: any) => {
            const matchedLocal = SERVICE_CATEGORIES.find(c => c.id === cat.slug);
            return {
              id: cat.id,
              slug: cat.slug,
              label: cat.name,
              icon: matchedLocal?.icon || 'construct-outline',
            };
          });
          setCategories(mapped);
        } else {
          setCategories(SERVICE_CATEGORIES.map(c => ({
            id: c.id,
            slug: c.id,
            label: c.label,
            icon: c.icon,
          })));
        }
      } catch (e) {
        console.warn('[ProfileSetup] Categories fetch exception:', e);
        setCategories(SERVICE_CATEGORIES.map(c => ({
          id: c.id,
          slug: c.id,
          label: c.label,
          icon: c.icon,
        })));
      }
    };

    fetchAreas();
    fetchCategories();
  }, []);

  // ─── Availability State Initialization ─────────────────────────
  useEffect(() => {
    const defaultAvailability: Record<string, { start: string; end: string }[]> = {};
    const fullDayPresetSlots = QUICK_PRESETS.find(p => p.label === 'Full Day')?.slots || [];
    next5Days.forEach(d => {
      defaultAvailability[d] = [...fullDayPresetSlots];
    });
    setAvailability(defaultAvailability);
    setSelectedDate(next5Days[0]);
  }, []);

  const allSuggestedAreas = [...new Set([...dynamicAreas, ...FALLBACK_AREAS])].slice(0, 12);

  // ─── Step Navigation Handlers ────────────────────────────────────
  const handleStep1Next = () => {
    setFullNameError(null);
    setPhoneError(null);
    setAreaError(null);
    setLocalError(null);

    let hasErr = false;
    if (!fullName.trim()) {
      setFullNameError('Please enter your name.');
      hasErr = true;
    } else if (fullName.trim().length > 100) {
      setFullNameError('Name must be under 100 characters.');
      hasErr = true;
    }

    if (isProvider) {
      if (!phone.trim()) {
        setPhoneError('Phone number is required for service providers.');
        hasErr = true;
      } else {
        const phoneClean = phone.replace(/[-\s]/g, '');
        if (!/^03\d{9}$/.test(phoneClean)) {
          setPhoneError('Enter a valid Pakistani mobile number (e.g., 03001234567).');
          hasErr = true;
        }
      }
    }

    if (!city.trim()) {
      setAreaError('City name is required.');
      hasErr = true;
    }

    if (!selectedArea) {
      setAreaError('Please select or type your service area.');
      hasErr = true;
    }

    if (hasErr) return;
    setCurrentStep(2);
  };

  const handleStep2Next = () => {
    setBusinessNameError(null);
    setCategoryError(null);
    setLocalError(null);

    let hasErr = false;
    if (!businessName.trim()) {
      setBusinessNameError('Business or professional name is required.');
      hasErr = true;
    } else if (businessName.trim().length > 100) {
      setBusinessNameError('Business name must be under 100 characters.');
      hasErr = true;
    }

    if (!selectedCategory) {
      setCategoryError('Please select a service category.');
      hasErr = true;
    }

    const pMin = parseInt(priceMin);
    const pMax = parseInt(priceMax);

    if (isNaN(pMin) || pMin <= 0) {
      setCategoryError('Please enter a valid minimum base price.');
      hasErr = true;
    }

    if (isNaN(pMax) || pMax < pMin) {
      setCategoryError('Maximum base price must be greater than or equal to minimum base price.');
      hasErr = true;
    }

    if (hasErr) return;

    // Default pre-select first 3 subservices under category if selection is empty
    if (selectedSubServices.length === 0 && selectedCategory) {
      const defaultSubs = SUB_SERVICES[selectedCategory] || [];
      setSelectedSubServices(defaultSubs.slice(0, 3));
      const prices: Record<string, string> = {};
      defaultSubs.forEach(s => {
        prices[s] = '1000';
      });
      setSubServicePrices(prev => ({ ...prices, ...prev }));
    }

    setCurrentStep(3);
  };

  const handleStep3Next = () => {
    setCategoryError(null);
    setLocalError(null);

    if (selectedSubServices.length === 0) {
      setCategoryError('Please select at least one subservice.');
      return;
    }

    let priceErr = false;
    selectedSubServices.forEach(sub => {
      const priceVal = parseInt(subServicePrices[sub]);
      if (isNaN(priceVal) || priceVal <= 0) {
        priceErr = true;
      }
    });

    if (priceErr) {
      setCategoryError('Please enter a valid custom price for all checked subservices.');
      return;
    }

    setCurrentStep(4);
  };

  // ─── Slot Toggles & Preset Actions ──────────────────────────────
  const toggleSlot = (dateStr: string, start: string, end: string) => {
    setAvailability(prev => {
      const current = prev[dateStr] || [];
      const exists = current.some(s => s.start === start);
      let updated;
      if (exists) {
        updated = current.filter(s => s.start !== start);
      } else {
        updated = [...current, { start, end }].sort((a, b) => a.start.localeCompare(b.start));
      }
      return { ...prev, [dateStr]: updated };
    });
  };

  const applyPreset = (dateStr: string, presetSlots: { start: string; end: string }[]) => {
    setAvailability(prev => {
      const current = prev[dateStr] || [];
      const merged = [...current];
      presetSlots.forEach(ps => {
        if (!merged.some(m => m.start === ps.start)) {
          merged.push(ps);
        }
      });
      return {
        ...prev,
        [dateStr]: merged.sort((a, b) => a.start.localeCompare(b.start)),
      };
    });
  };

  const clearDaySlots = (dateStr: string) => {
    setAvailability(prev => ({ ...prev, [dateStr]: [] }));
  };

  const applyToAllDays = () => {
    const currentSlots = availability[selectedDate] || [];
    setAvailability(prev => {
      const updated = { ...prev };
      next5Days.forEach(d => {
        updated[d] = [...currentSlots];
      });
      return updated;
    });
  };

  // ─── Final Complete Handlers ─────────────────────────────────────
  const handleCustomerComplete = async () => {
    setLocalError(null);
    clearError();
    setFullNameError(null);
    setAreaError(null);

    let hasErr = false;
    if (!fullName.trim()) {
      setFullNameError('Please enter your full name.');
      hasErr = true;
    }

    if (!selectedArea) {
      setAreaError('Please select or type your area.');
      hasErr = true;
    }

    if (hasErr) return;

    if (user) {
      const createResult = await createProfile({
        id: user.id,
        full_name: fullName.trim(),
        phone: phone.trim() || undefined,
        role: 'customer',
        city: city.trim() || 'Lahore',
        area: selectedArea || undefined,
      });

      if (createResult.error) {
        setLocalError(createResult.error);
        return;
      }
    }
    onProfileComplete();
  };

  const handleFinalProviderComplete = async () => {
    setLocalError(null);
    clearError();

    if (!fullName.trim() || !phone.trim() || !selectedArea) {
      setLocalError('Please complete Step 1: Contact & Location details.');
      setCurrentStep(1);
      return;
    }

    if (!businessName.trim() || !selectedCategory) {
      setLocalError('Please complete Step 2: Professional Profile.');
      setCurrentStep(2);
      return;
    }

    if (selectedSubServices.length === 0) {
      setLocalError('Please select at least one skill / subservice in Step 3.');
      setCurrentStep(3);
      return;
    }

    if (!user) {
      setLocalError('Authentication session not found. Please log in again.');
      return;
    }

    try {
      // 1. Create Profile Row in profiles table
      const profileRes = await createProfile({
        id: user.id,
        full_name: fullName.trim(),
        phone: phone.trim(),
        role: 'provider',
        city: city.trim() || 'Unknown',
        area: selectedArea,
      });

      if (profileRes.error) {
        setLocalError(profileRes.error);
        return;
      }

      // 2. Fetch selected category primary UUID
      const { data: catData } = await supabase
        .from('service_categories')
        .select('id')
        .eq('slug', selectedCategory)
        .single();

      // 3. Upsert Provider Row in providers table
      const { data: provData, error: provErr } = await supabase
        .from('providers')
        .upsert({
          user_id: user.id,
          business_name: businessName.trim(),
          category_id: catData?.id || null,
          area: selectedArea,
          city: city.trim() || 'Unknown',
          address: address.trim() || '',
          price_min: parseInt(priceMin) || 1000,
          price_max: parseInt(priceMax) || 5000,
          status: 'available',
          verified: false,
          trust_score: 50,
          rating: 0,
          completed_jobs: 0,
          response_time_minutes: 30,
        }, { onConflict: 'user_id' })
        .select()
        .single();

      if (provErr) {
        console.warn('[ProfileSetup] Provider upsert failed:', provErr.message);
        setLocalError('Failed to save provider details: ' + provErr.message);
        return;
      }

      if (provData) {
        // 4. Save checked subservices with custom pricing in provider_services
        await supabase
          .from('provider_services')
          .delete()
          .eq('provider_id', provData.id);

        const servicesToInsert = selectedSubServices.map(name => ({
          provider_id: provData.id,
          service_name: name,
          description: `${name} standard professional services in ${selectedArea || city.trim()}.`,
          base_price: parseInt(subServicePrices[name]) || 1000,
        }));

        const { error: servErr } = await supabase
          .from('provider_services')
          .insert(servicesToInsert);

        if (servErr) {
          console.warn('[ProfileSetup] provider_services insert error:', servErr.message);
        }

        // 5. Save availability slots
        await supabase
          .from('availability_slots')
          .delete()
          .eq('provider_id', provData.id)
          .in('slot_date', next5Days)
          .eq('status', 'available');

        const slotsToInsert: any[] = [];
        Object.entries(availability).forEach(([dateStr, slotsArray]) => {
          slotsArray.forEach(slot => {
            slotsToInsert.push({
              provider_id: provData.id,
              slot_date: dateStr,
              start_time: slot.start,
              end_time: slot.end,
              status: 'available',
            });
          });
        });

        if (slotsToInsert.length > 0) {
          const { error: slotsErr } = await supabase
            .from('availability_slots')
            .insert(slotsToInsert);
          if (slotsErr) {
            console.warn('[ProfileSetup] availability_slots insert error:', slotsErr.message);
          }
        }
      }

      // 6. Reload status in Zustand store to enable routing access
      await checkProviderSetup();

      // 7. Route complete
      onProfileComplete();
    } catch (e: any) {
      console.warn('[ProfileSetup] Completion exception:', e);
      setLocalError(e.message || 'An unexpected error occurred during onboarding.');
    }
  };

  const displayError = localError || error;

  // ─── Rendering Layout Elements ──────────────────────────────────
  const renderStepIndicator = () => {
    if (!isProvider) return null;
    return (
      <View style={styles.stepIndicatorContainer}>
        <View style={styles.stepIndicatorRow}>
          {[1, 2, 3, 4].map((step) => {
            const isActive = step === currentStep;
            const isCompleted = step < currentStep;
            return (
              <React.Fragment key={step}>
                <View style={[
                  styles.stepIndicatorDot,
                  isActive && styles.stepIndicatorDotActive,
                  isCompleted && styles.stepIndicatorDotCompleted
                ]}>
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={12} color="#0B0B0B" />
                  ) : (
                    <Text style={[
                      styles.stepIndicatorDotText,
                      isActive && styles.stepIndicatorDotTextActive
                    ]}>{step}</Text>
                  )}
                </View>
                {step < 4 && (
                  <View style={[
                    styles.stepIndicatorLine,
                    isCompleted && styles.stepIndicatorLineCompleted
                  ]} />
                )}
              </React.Fragment>
            );
          })}
        </View>
        <Text style={styles.stepIndicatorLabel}>
          {currentStep === 1 && 'Step 1 of 4: Contact & Location'}
          {currentStep === 2 && 'Step 2 of 4: Professional Profile'}
          {currentStep === 3 && 'Step 3 of 4: Skills & Pricing'}
          {currentStep === 4 && 'Step 4 of 4: Define Availability'}
        </Text>
      </View>
    );
  };

  const renderStep1 = () => (
    <View style={styles.stepCard}>
      <Text style={styles.stepCardTitle}>Contact & Location</Text>
      <Text style={styles.stepCardSubtitle}>We need your contact info and primary service area to set up your account.</Text>

      {/* Name */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Full Name *</Text>
        <View style={[styles.inputWrapper, fullNameError ? styles.inputWrapperError : null]}>
          <Ionicons name="person-outline" size={20} color={fullNameError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder="Enter your personal name"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            value={fullName}
            onChangeText={(t) => { setFullName(t); setFullNameError(null); }}
            editable={!isLoading}
          />
        </View>
        {fullNameError && <Text style={styles.fieldErrorText}>{fullNameError}</Text>}
      </View>

      {/* Phone */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Phone Number *</Text>
        <View style={[styles.inputWrapper, phoneError ? styles.inputWrapperError : null]}>
          <Ionicons name="call-outline" size={20} color={phoneError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder="03XX-XXXXXXX"
            placeholderTextColor={colors.placeholder}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(t) => { setPhone(t); setPhoneError(null); }}
            editable={!isLoading}
          />
        </View>
        {phoneError && <Text style={styles.fieldErrorText}>{phoneError}</Text>}
        <Text style={styles.fieldHint}>Customers will receive this number to contact you once they book a slot.</Text>
      </View>

      {/* City */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>City *</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="location-outline" size={20} color={colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Islamabad"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            value={city}
            onChangeText={setCity}
            editable={!isLoading}
          />
        </View>
      </View>

      {/* Suggested Area Chips */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Select Primary Service Area *</Text>
        <View style={styles.areaChipsContainer}>
          {allSuggestedAreas.map((area) => {
            const isSelected = selectedArea === area;
            return (
              <Pressable
                key={area}
                style={[
                  styles.areaChipItem,
                  isSelected && styles.areaChipItemSelected,
                  areaError && !selectedArea && { borderColor: '#FF4D4F' }
                ]}
                onPress={() => { setSelectedArea(area); setAreaError(null); }}
                disabled={isLoading}
              >
                <Text style={[styles.areaChipText, isSelected && styles.areaChipTextSelected]}>
                  {area}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Dynamic type-in search */}
        <View style={[styles.inputWrapper, { marginTop: spacing.sm }]}>
          <Ionicons name="search-outline" size={16} color={colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={[styles.textInput, { height: 48 }]}
            placeholder="Or type a custom sector/area..."
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            value={selectedArea || ''}
            onChangeText={(t) => { setSelectedArea(t); setAreaError(null); }}
            editable={!isLoading}
          />
        </View>
        {areaError && <Text style={styles.fieldErrorText}>{areaError}</Text>}
      </View>

      {/* Street Address */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Shop or Street Address</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="map-outline" size={20} color={colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={[styles.textInput, { height: 48 }]}
            placeholder="e.g. Shop 5, G-13/1 Markaz"
            placeholderTextColor={colors.placeholder}
            value={address}
            onChangeText={setAddress}
            editable={!isLoading}
          />
        </View>
        <Text style={styles.fieldHint}>Useful for mapping and precise client bookings.</Text>
      </View>

      <Pressable
        style={[buttonStyles.primary, (!fullName.trim() || !phone.trim() || !selectedArea) && buttonStyles.disabled]}
        onPress={handleStep1Next}
        disabled={!fullName.trim() || !phone.trim() || !selectedArea}
      >
        <Text style={styles.primaryButtonText}>Continue to Profile Setup</Text>
        <Ionicons name="arrow-forward" size={16} color={colors.textOnPrimary} />
      </Pressable>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepCard}>
      <Text style={styles.stepCardTitle}>Professional Details</Text>
      <Text style={styles.stepCardSubtitle}>Complete your business details and select your service category.</Text>

      {/* Business Name */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Business / Professional Name *</Text>
        <View style={[styles.inputWrapper, businessNameError && styles.inputWrapperError]}>
          <Ionicons name="briefcase-outline" size={20} color={businessNameError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Al-Rehman Electricians"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            value={businessName}
            onChangeText={(t) => { setBusinessName(t); setBusinessNameError(null); }}
            editable={!isLoading}
          />
        </View>
        {businessNameError && <Text style={styles.fieldErrorText}>{businessNameError}</Text>}
      </View>

      {/* Service Category */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Primary Category *</Text>
        <View style={styles.categoryChipsContainer}>
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.slug;
            return (
              <Pressable
                key={cat.slug}
                style={[
                  styles.categoryChipItem,
                  isSelected && styles.categoryChipItemSelected,
                  categoryError && !selectedCategory && { borderColor: '#FF4D4F' }
                ]}
                onPress={() => {
                  setSelectedCategory(cat.slug);
                  setCategoryError(null);
                  setSelectedSubServices(SUB_SERVICES[cat.slug] || []);
                  const prices: Record<string, string> = {};
                  (SUB_SERVICES[cat.slug] || []).forEach(s => {
                    prices[s] = '1000';
                  });
                  setSubServicePrices(prices);
                }}
                disabled={isLoading}
              >
                <Ionicons name={cat.icon as any} size={16} color={isSelected ? '#0B0B0B' : colors.textSecondary} />
                <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextSelected]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {categoryError && <Text style={styles.fieldErrorText}>{categoryError}</Text>}
      </View>

      {/* Description */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Business Description (Experience, specializations)</Text>
        <View style={[styles.inputWrapper, { height: 100, alignItems: 'flex-start', paddingTop: spacing.xs }]}>
          <TextInput
            style={[styles.textInput, { height: 85, textAlignVertical: 'top' }]}
            placeholder="Tell clients about your years of experience, work quality, and tools..."
            placeholderTextColor={colors.placeholder}
            multiline
            maxLength={500}
            value={description}
            onChangeText={setDescription}
            editable={!isLoading}
          />
        </View>
        <Text style={[styles.fieldHint, { textAlign: 'right' }]}>{description.length}/500 chars</Text>
      </View>

      {/* Price Range */}
      <Text style={styles.inputLabel}>Standard Price Range (PKR) *</Text>
      <Text style={styles.fieldHint}>Indicate standard range for client matching and search filters.</Text>
      <View style={styles.priceRangeRow}>
        <View style={[styles.inputWrapper, { flex: 1 }]}>
          <Text style={styles.priceFieldPrefix}>Min</Text>
          <TextInput
            style={styles.textInput}
            placeholder="1000"
            placeholderTextColor={colors.placeholder}
            keyboardType="number-pad"
            value={priceMin}
            onChangeText={setPriceMin}
            editable={!isLoading}
          />
          <Text style={styles.priceFieldSuffix}>PKR</Text>
        </View>
        <View style={[styles.inputWrapper, { flex: 1 }]}>
          <Text style={styles.priceFieldPrefix}>Max</Text>
          <TextInput
            style={styles.textInput}
            placeholder="5000"
            placeholderTextColor={colors.placeholder}
            keyboardType="number-pad"
            value={priceMax}
            onChangeText={setPriceMax}
            editable={!isLoading}
          />
          <Text style={styles.priceFieldSuffix}>PKR</Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.navigationButtonRow}>
        <Pressable
          style={[buttonStyles.secondary, { flex: 1 }]}
          onPress={() => setCurrentStep(1)}
        >
          <Ionicons name="arrow-back" size={16} color={colors.textPrimary} />
          <Text style={styles.secondaryButtonText}>Back</Text>
        </Pressable>

        <Pressable
          style={[buttonStyles.primary, { flex: 2 }, (!businessName.trim() || !selectedCategory) && buttonStyles.disabled]}
          onPress={handleStep2Next}
          disabled={!businessName.trim() || !selectedCategory}
        >
          <Text style={styles.primaryButtonText}>Next: Skills & Prices</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.textOnPrimary} />
        </Pressable>
      </View>
    </View>
  );

  const renderStep3 = () => {
    const subServicesList = SUB_SERVICES[selectedCategory || ''] || [];
    return (
      <View style={styles.stepCard}>
        <Text style={styles.stepCardTitle}>Select Skills & Set Base Prices</Text>
        <Text style={styles.stepCardSubtitle}>Select all tasks you offer. You can customize the base price (PKR) for each.</Text>

        {categoryError && <Text style={[styles.fieldErrorText, { marginBottom: spacing.md }]}>{categoryError}</Text>}

        <ScrollView style={styles.subServicesScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.subServicesPricingContainer}>
            {subServicesList.map((sub) => {
              const isChecked = selectedSubServices.includes(sub);
              const customPrice = subServicePrices[sub] || '1000';

              return (
                <View
                  key={sub}
                  style={[
                    styles.subServicePriceCard,
                    isChecked && styles.subServicePriceCardActive
                  ]}
                >
                  <Pressable
                    style={styles.subServiceHeader}
                    onPress={() => {
                      if (isChecked) {
                        setSelectedSubServices(prev => prev.filter(s => s !== sub));
                      } else {
                        setSelectedSubServices(prev => [...prev, sub]);
                        setSubServicePrices(prev => ({
                          ...prev,
                          [sub]: prev[sub] || '1000'
                        }));
                      }
                    }}
                  >
                    <Ionicons
                      name={isChecked ? "checkbox" : "square-outline"}
                      size={20}
                      color={isChecked ? colors.primary : colors.placeholder}
                    />
                    <Text style={[
                      styles.subServiceLabelText,
                      isChecked && styles.subServiceLabelTextActive
                    ]}>
                      {sub}
                    </Text>
                  </Pressable>

                  {isChecked && (
                    <View style={styles.subServicePriceInputRow}>
                      <Text style={styles.subServicePriceLabel}>Base Price:</Text>
                      <View style={styles.subServicePriceInputWrapper}>
                        <TextInput
                          style={styles.subServicePriceTextInput}
                          keyboardType="number-pad"
                          value={customPrice}
                          onChangeText={(priceText) => {
                            setSubServicePrices(prev => ({
                              ...prev,
                              [sub]: priceText
                            }));
                          }}
                        />
                        <Text style={styles.pkrCurrencyText}>PKR</Text>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </ScrollView>

        {/* Actions */}
        <View style={styles.navigationButtonRow}>
          <Pressable
            style={[buttonStyles.secondary, { flex: 1 }]}
            onPress={() => setCurrentStep(2)}
          >
            <Ionicons name="arrow-back" size={16} color={colors.textPrimary} />
            <Text style={styles.secondaryButtonText}>Back</Text>
          </Pressable>

          <Pressable
            style={[buttonStyles.primary, { flex: 2 }, selectedSubServices.length === 0 && buttonStyles.disabled]}
            onPress={handleStep3Next}
            disabled={selectedSubServices.length === 0}
          >
            <Text style={styles.primaryButtonText}>Next: Set Availability</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.textOnPrimary} />
          </Pressable>
        </View>
      </View>
    );
  };

  const renderStep4 = () => {
    const activeSlots = availability[selectedDate] || [];
    const dateLabel = getDateLabel(selectedDate);

    return (
      <View style={styles.stepCard}>
        <Text style={styles.stepCardTitle}>Define Service Availability</Text>
        <Text style={styles.stepCardSubtitle}>Customers can only book times you mark as available. Set presets or custom slots.</Text>

        {/* Horizontal Dates Calendar Scroll */}
        <View style={styles.horizontalCalendarContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.calendarScrollContent}>
            {next5Days.map((d) => {
              const active = d === selectedDate;
              const dateObj = new Date(d + 'T00:00:00');
              const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
              const dayNum = dateObj.getDate();
              const isToday = d === next5Days[0];
              const slotsCount = (availability[d] || []).length;

              return (
                <Pressable
                  key={d}
                  style={[
                    styles.calendarDayCard,
                    active && styles.calendarDayCardActive,
                    shadows.sm
                  ]}
                  onPress={() => setSelectedDate(d)}
                >
                  <Text style={[styles.calendarDayNameText, active && styles.calendarDayNameTextActive]}>
                    {isToday ? 'Today' : dayName}
                  </Text>
                  <Text style={[styles.calendarDayNumText, active && styles.calendarDayNumTextActive]}>
                    {dayNum}
                  </Text>
                  {slotsCount > 0 ? (
                    <View style={[styles.slotsBadge, active && styles.slotsBadgeActive]}>
                      <Text style={[styles.slotsBadgeText, active && styles.slotsBadgeTextActive]}>
                        {slotsCount} slots
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.slotsBadgeEmpty}>
                      <Text style={styles.slotsBadgeTextEmpty}>Closed</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Presets Row */}
        <View style={styles.presetsHeaderRow}>
          <Text style={styles.stepMiniSectionTitle}>Quick Add Presets for {dateLabel}</Text>
          {activeSlots.length > 0 && (
            <Pressable onPress={() => clearDaySlots(selectedDate)} style={styles.clearPresetBtn}>
              <Ionicons name="trash-outline" size={12} color="#EF4444" />
              <Text style={styles.clearPresetText}>Clear Day</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.presetsGridContainer}>
          {QUICK_PRESETS.map((preset) => (
            <Pressable
              key={preset.label}
              style={[styles.presetCardItem, shadows.xs]}
              onPress={() => applyPreset(selectedDate, preset.slots)}
            >
              <Ionicons
                name={
                  (preset.label === 'Morning' ? 'sunny-outline' :
                  preset.label === 'Afternoon' ? 'sunny-outline' :
                  preset.label === 'Evening' ? 'moon-outline' : 'time-outline') as any
                }
                size={16}
                color="#0B0B0B"
              />
              <Text style={styles.presetLabelText}>{preset.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Apply to all days helper */}
        <Pressable
          style={[styles.applyToAllButton, shadows.xs]}
          onPress={applyToAllDays}
        >
          <Ionicons name="copy-outline" size={16} color="#0B0B0B" />
          <Text style={styles.applyToAllButtonText}>Apply {dateLabel}'s slots to All 5 Days</Text>
        </Pressable>

        {/* Custom Hour Grid */}
        <Text style={styles.stepMiniSectionTitle}>Toggle Specific Slots</Text>
        <ScrollView style={styles.timeSlotsScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.timeSlotsGrid}>
            {TIME_OPTIONS.map((opt) => {
              const isChecked = activeSlots.some(s => s.start === opt.start);
              return (
                <Pressable
                  key={opt.start}
                  style={[
                    styles.timeSlotChip,
                    isChecked && styles.timeSlotChipActive
                  ]}
                  onPress={() => toggleSlot(selectedDate, opt.start, opt.end)}
                >
                  <Text style={[
                    styles.timeSlotChipText,
                    isChecked && styles.timeSlotChipTextActive
                  ]}>
                    {formatTime(opt.start)}
                  </Text>
                  {isChecked && <Ionicons name="checkmark-circle-outline" size={12} color="#0B0B0B" />}
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Actions */}
        <View style={styles.navigationButtonRow}>
          <Pressable
            style={[buttonStyles.secondary, { flex: 1 }]}
            onPress={() => setCurrentStep(3)}
          >
            <Ionicons name="arrow-back" size={16} color={colors.textPrimary} />
            <Text style={styles.secondaryButtonText}>Back</Text>
          </Pressable>

          <Pressable
            style={[buttonStyles.primary, { flex: 2 }]}
            onPress={handleFinalProviderComplete}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.textOnPrimary} />
            ) : (
              <>
                <Text style={styles.primaryButtonText}>Finish & Save</Text>
                <Ionicons name="checkmark-done" size={18} color={colors.textOnPrimary} />
              </>
            )}
          </Pressable>
        </View>
      </View>
    );
  };

  const renderCustomerStep = () => (
    <View style={styles.stepCard}>
      <Text style={styles.stepCardTitle}>Create Profile</Text>
      <Text style={styles.stepCardSubtitle}>Provide your name and select your home sector to discover trusted local Ustads.</Text>

      {/* Name */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Full Name *</Text>
        <View style={[styles.inputWrapper, fullNameError ? styles.inputWrapperError : null]}>
          <Ionicons name="person-outline" size={20} color={fullNameError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder="Enter your full name"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            value={fullName}
            onChangeText={(t) => { setFullName(t); setFullNameError(null); }}
            editable={!isLoading}
          />
        </View>
        {fullNameError && <Text style={styles.fieldErrorText}>{fullNameError}</Text>}
      </View>

      {/* Phone */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Phone Number (Optional)</Text>
        <View style={[styles.inputWrapper, phoneError ? styles.inputWrapperError : null]}>
          <Ionicons name="call-outline" size={20} color={phoneError ? '#FF4D4F' : colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder="03XX-XXXXXXX"
            placeholderTextColor={colors.placeholder}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(t) => { setPhone(t); setPhoneError(null); }}
            editable={!isLoading}
          />
        </View>
        {phoneError && <Text style={styles.fieldErrorText}>{phoneError}</Text>}
      </View>

      {/* City */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>City *</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="location-outline" size={20} color={colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            placeholder="e.g. Islamabad"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            value={city}
            onChangeText={setCity}
            editable={!isLoading}
          />
        </View>
      </View>

      {/* Area Chips */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Select Your Area *</Text>
        <View style={styles.areaChipsContainer}>
          {allSuggestedAreas.map((area) => {
            const isSelected = selectedArea === area;
            return (
              <Pressable
                key={area}
                style={[
                  styles.areaChipItem,
                  isSelected && styles.areaChipItemSelected,
                  areaError && !selectedArea && { borderColor: '#FF4D4F' }
                ]}
                onPress={() => { setSelectedArea(area); setAreaError(null); }}
                disabled={isLoading}
              >
                <Text style={[styles.areaChipText, isSelected && styles.areaChipTextSelected]}>
                  {area}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.inputWrapper, { marginTop: spacing.sm }]}>
          <Ionicons name="search-outline" size={16} color={colors.placeholder} style={styles.inputIcon} />
          <TextInput
            style={[styles.textInput, { height: 48 }]}
            placeholder="Or type a custom sector/area..."
            placeholderTextColor={colors.placeholder}
            autoCapitalize="words"
            value={selectedArea || ''}
            onChangeText={(t) => { setSelectedArea(t); setAreaError(null); }}
            editable={!isLoading}
          />
        </View>
        {areaError && <Text style={styles.fieldErrorText}>{areaError}</Text>}
      </View>

      <Pressable
        style={[buttonStyles.primaryBlack, (!fullName.trim() || !selectedArea) && buttonStyles.disabled]}
        onPress={handleCustomerComplete}
        disabled={isLoading || !fullName.trim() || !selectedArea}
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text style={styles.primaryBlackButtonText}>Complete Setup</Text>
            <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
          </>
        )}
      </Pressable>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ─────────────────────────────────────────────── */}
        <View style={styles.header}>
          <LogoImage variant="primary" style={styles.logoImage} />
          <Text style={styles.title}>Ustad G Onboarding</Text>
          <Text style={styles.subtitle}>Set up your profile to connect with trusted services</Text>
        </View>

        {renderStepIndicator()}

        {displayError && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.errorBannerText}>{displayError}</Text>
          </View>
        )}

        {/* ── Wizard Form Renderer ────────────────────────────────── */}
        {!isProvider && renderCustomerStep()}
        {isProvider && currentStep === 1 && renderStep1()}
        {isProvider && currentStep === 2 && renderStep2()}
        {isProvider && currentStep === 3 && renderStep3()}
        {isProvider && currentStep === 4 && renderStep4()}

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.ml,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl * 2,
  },
  header: { alignItems: 'center', marginBottom: spacing.md },
  logoImage: { marginBottom: spacing.xxs },
  title: {
    fontSize: typography.sizes.xxl,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.xxs,
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: spacing.md,
  },

  // Stepper indicator styles
  stepIndicatorContainer: {
    alignItems: 'center',
    marginBottom: spacing.lg,
    width: '100%',
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '80%',
    marginBottom: spacing.xs,
  },
  stepIndicatorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIndicatorDotActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  stepIndicatorDotCompleted: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  stepIndicatorDotText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  stepIndicatorDotTextActive: {
    color: '#0B0B0B',
  },
  stepIndicatorLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.border,
  },
  stepIndicatorLineCompleted: {
    backgroundColor: colors.accent,
  },
  stepIndicatorLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 4,
  },

  // Error Banner
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF4D4F',
    borderRadius: radii.card,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  errorBannerText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // Setup Step Card General style
  stepCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.xl,
    ...shadows.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepCardTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  stepCardSubtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: spacing.lg,
  },

  // Input groups
  inputGroup: { marginBottom: spacing.md },
  inputLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 6,
    marginLeft: 2,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FCFAF6',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#EFECE6',
    paddingHorizontal: spacing.md,
  },
  inputWrapperError: {
    borderColor: '#FF4D4F',
    backgroundColor: '#FFF2F2',
  },
  inputIcon: { marginRight: spacing.sm },
  textInput: {
    flex: 1,
    height: 52,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  fieldErrorText: {
    color: '#FF4D4F',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
    marginLeft: 4,
  },
  fieldHint: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
    paddingLeft: 4,
  },

  // Suggested areas grid chips
  areaChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 4,
  },
  areaChipItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  areaChipItemSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  areaChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  areaChipTextSelected: {
    color: '#0B0B0B',
    fontWeight: '800',
  },

  // Category Selector Grid Chips
  categoryChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 4,
  },
  categoryChipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radii.full,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#EFECE6',
  },
  categoryChipItemSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  categoryChipTextSelected: {
    color: '#0B0B0B',
    fontWeight: '800',
  },

  // Price range row input
  priceRangeRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  priceFieldPrefix: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textTertiary,
    marginRight: 6,
  },
  priceFieldSuffix: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textTertiary,
    marginLeft: 6,
  },

  // Step navigation buttons
  navigationButtonRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  primaryButtonText: {
    color: '#0B0B0B',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  primaryBlackButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },

  // Step 3 Subservices pricing elements
  subServicesScroll: {
    maxHeight: 280,
    marginBottom: spacing.md,
  },
  subServicesPricingContainer: {
    flexDirection: 'column',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  subServicePriceCard: {
    backgroundColor: '#FCFAF6',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#EFECE6',
    padding: spacing.md,
  },
  subServicePriceCardActive: {
    backgroundColor: '#FFFDF6',
    borderColor: colors.accent,
  },
  subServiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  subServiceLabelText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    flex: 1,
  },
  subServiceLabelTextActive: {
    color: colors.textPrimary,
    fontWeight: '800',
  },
  subServicePriceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#EFECE6',
  },
  subServicePriceLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  subServicePriceInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E9ECEF',
    paddingHorizontal: 8,
  },
  subServicePriceTextInput: {
    width: 65,
    height: 36,
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '800',
    textAlign: 'center',
  },
  pkrCurrencyText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textTertiary,
    marginLeft: 4,
  },

  // Step 4 Calendar elements
  stepMiniSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  horizontalCalendarContainer: {
    marginBottom: spacing.md,
  },
  calendarScrollContent: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingBottom: 6,
  },
  calendarDayCard: {
    width: 72,
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  calendarDayCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  calendarDayNameText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  calendarDayNameTextActive: {
    color: '#FFFFFF',
  },
  calendarDayNumText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  calendarDayNumTextActive: {
    color: '#FFFFFF',
  },
  slotsBadge: {
    marginTop: 6,
    backgroundColor: '#FFF9E6',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  slotsBadgeActive: {
    backgroundColor: '#333',
  },
  slotsBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: colors.accentDeep,
  },
  slotsBadgeTextActive: {
    color: colors.accent,
  },
  slotsBadgeEmpty: {
    marginTop: 6,
    backgroundColor: '#F8F9FA',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  slotsBadgeTextEmpty: {
    fontSize: 8,
    fontWeight: '700',
    color: colors.textTertiary,
  },

  // Presets styling
  presetsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  clearPresetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  clearPresetText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#EF4444',
  },
  presetsGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  presetCardItem: {
    width: '22.8%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  presetLabelText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textPrimary,
  },

  // Apply to all helper button
  applyToAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 10,
    marginBottom: spacing.xs,
  },
  applyToAllButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0B0B0B',
  },

  // Specific Custom Slots Grid
  timeSlotsScroll: {
    maxHeight: 180,
  },
  timeSlotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  timeSlotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FCFAF6',
    borderWidth: 1,
    borderColor: '#EFECE6',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  timeSlotChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  timeSlotChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  timeSlotChipTextActive: {
    color: '#0B0B0B',
    fontWeight: '800',
  },
});
