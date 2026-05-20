/**
 * GeminiVoiceOverlay — Full-Screen Live Voice Conversation Screen
 *
 * Presents a real-time voice session with Gemini Live API.
 * All AI intelligence lives server-side (tool calls via Edge Function).
 * This screen handles only: UI rendering, user taps, animations.
 *
 * Flow:
 *   1. Opens → connects to Gemini Live → Gemini greets user
 *   2. User speaks → VAD detects → Gemini responds
 *   3. Gemini calls search_providers → provider cards slide up
 *   4. User taps a provider card → sendTextTurn → Gemini confirms
 *   5. Gemini calls create_booking → success banner
 *   6. User closes → back to AIChatScreen with booking in history
 *
 * AGENTS.md §15: Apple-style, minimal, premium voice UI.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useKeepAwake } from 'expo-keep-awake';

import { useGeminiLive } from '../hooks/useGeminiLive';
import VoiceWaveform from '../components/ui/VoiceWaveform';
import LiveTranscriptView from '../components/ui/LiveTranscriptView';
import ChatProviderCard from '../components/features/ChatProviderCard';
import BookingConfirmCard from '../components/features/BookingConfirmCard';
import BookingSuccessCard from '../components/features/BookingSuccessCard';
import LogoImage from '../components/ui/LogoImage';
import { colors, spacing } from '../theme';
import type { RankedProviderResult } from '../services/agent';
import styles from './GeminiVoiceOverlay.styles';

// ─── Status helpers ───────────────────────────────────────────────────────────

const STATUS_LABEL: Record<string, string> = {
  idle:             'Initializing...',
  connecting:       'Connecting...',
  connected:        'Connected • Listening',
  user_speaking:    'Listening...',
  gemini_speaking:  'Ustad G is speaking',
  processing:       'Searching...',
  error:            'Connection error',
  ended:            'Call ended',
};

const STATUS_COLOR: Record<string, string> = {
  idle:             colors.textTertiary,
  connecting:       colors.textTertiary,
  connected:        '#22C55E',
  user_speaking:    colors.accent,
  gemini_speaking:  colors.primary,
  processing:       '#F59E0B',
  error:            '#EF4444',
  ended:            colors.textTertiary,
};

// ─── Animated mic rings (pulse when user speaking) ────────────────────────────

function MicPulseRings({ active, color }: { active: boolean; color: string }) {
  const ring1 = useRef(new Animated.Value(1)).current;
  const ring2 = useRef(new Animated.Value(1)).current;
  const opacity1 = useRef(new Animated.Value(0)).current;
  const opacity2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      ring1.setValue(1); ring2.setValue(1);
      opacity1.setValue(0); opacity2.setValue(0);
      return;
    }
    const anim = Animated.loop(
      Animated.stagger(300, [
        Animated.parallel([
          Animated.timing(ring1, { toValue: 1.6, duration: 900, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(opacity1, { toValue: 0, duration: 900, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(ring2, { toValue: 1.6, duration: 900, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(opacity2, { toValue: 0, duration: 900, useNativeDriver: true }),
        ]),
      ])
    );
    opacity1.setValue(0.35);
    opacity2.setValue(0.20);
    ring1.setValue(1);
    ring2.setValue(1);
    anim.start();
    return () => anim.stop();
  }, [active]);

  if (!active) return null;

  return (
    <>
      <Animated.View style={[styles.micOuterRing, {
        position: 'absolute',
        borderWidth: 2,
        borderColor: color,
        opacity: opacity1,
        transform: [{ scale: ring1 }],
        borderRadius: 50,
        width: 100,
        height: 100,
      }]} />
      <Animated.View style={[styles.micOuterRing, {
        position: 'absolute',
        borderWidth: 1.5,
        borderColor: color,
        opacity: opacity2,
        transform: [{ scale: ring2 }],
        borderRadius: 50,
        width: 100,
        height: 100,
      }]} />
    </>
  );
}

// ─── Agent Steps Panel ────────────────────────────────────────────────────────

function AgentStepsPanel({ steps }: { steps: { id: string; title: string; status: string }[] }) {
  if (steps.length === 0) return null;

  const STEP_ICON: Record<string, string> = {
    pending:   'circle',
    active:    'loader',
    completed: 'check-circle',
    failed:    'x-circle',
  };

  return (
    <View style={styles.stepsCard}>
      {steps.map((step) => {
        const statusStyle =
          step.status === 'completed' ? styles.stepIconDone :
          step.status === 'active'    ? styles.stepIconActive :
          step.status === 'failed'    ? styles.stepIconFailed :
          styles.stepIconPending;
        const textStyle =
          step.status === 'completed' ? styles.stepTextDone :
          step.status === 'active'    ? styles.stepTextActive :
          step.status === 'failed'    ? styles.stepTextFailed :
          styles.stepTextPending;
        const iconColor =
          step.status === 'completed' ? '#22C55E' :
          step.status === 'active'    ? colors.accent :
          step.status === 'failed'    ? '#EF4444' :
          colors.textTertiary;

        return (
          <View key={step.id} style={styles.stepRow}>
            <View style={[styles.stepIcon, statusStyle]}>
              {step.status === 'active'
                ? <ActivityIndicator size="small" color={colors.accent} />
                : <Feather name={STEP_ICON[step.status] as any} size={13} color={iconColor} />
              }
            </View>
            <Text style={[styles.stepText, textStyle]} numberOfLines={1}>
              {step.title}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function GeminiVoiceOverlay() {
  // Keep screen awake during the voice call
  useKeepAwake();

  const router = useRouter();
  const params = useLocalSearchParams<{ initialText?: string }>();

  const {
    status,
    connect,
    disconnect,
    isMuted,
    toggleMute,
    providers,
    bookingSuccess,
    agentSteps,
    transcriptLines,
    sendTextTurn,
    audioLevels,
    isGeminiSpeaking,
    isUserSpeaking,
    errorMessage,
  } = useGeminiLive();

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | undefined>();
  const [selectedProvider, setSelectedProvider] = useState<RankedProviderResult | null>(null);
  const [showBookingConfirm, setShowBookingConfirm] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [textInput, setTextInput] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  const isAndroid = Platform.OS === 'android';

  // ── On mount: get location + connect ─────────────────────────────────────

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    (async () => {
      // Try to get GPS location for better provider search
      try {
        const { status: perm } = await Location.requestForegroundPermissionsAsync();
        if (!mountedRef.current) return; // Guard: component unmounted during async
        if (perm === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          if (!mountedRef.current) return;
          setUserLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
          await connect({ lat: loc.coords.latitude, lng: loc.coords.longitude });
        } else {
          await connect();
        }
      } catch {
        if (mountedRef.current) {
          await connect();
        }
      }
    })();

    return () => {
      mountedRef.current = false;
      disconnect();
    };
  }, []);

  // After connect, if initial text provided (from chat screen), send it
  useEffect(() => {
    if (status === 'connected' && params.initialText) {
      setTimeout(() => sendTextTurn(params.initialText!), 800);
    }
  }, [status]);

  // Auto-scroll to bottom when new content appears
  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, [providers, bookingSuccess, agentSteps.length]);

  // ── Provider selection ────────────────────────────────────────────────────

  const handleSelectProvider = useCallback((provider: RankedProviderResult) => {
    setSelectedProvider(provider);
    setShowBookingConfirm(true);

    // Tell Gemini which provider was selected (minimal — details are already in context)
    const slot = provider.available_slots?.[0];
    sendTextTurn(
      `${provider.business_name} select kiya. Book karo${slot ? ` kal ${slot.start_time.slice(0, 5)}` : ''}.`
    );
  }, [sendTextTurn]);

  // ── Booking confirmation ──────────────────────────────────────────────────

  const handleConfirmBooking = useCallback(() => {
    setIsConfirming(true);
    setShowBookingConfirm(false);
    sendTextTurn('Haan confirm karo');
    setTimeout(() => setIsConfirming(false), 5000);
  }, [sendTextTurn]);

  const handleCancelBooking = useCallback(() => {
    setShowBookingConfirm(false);
    setSelectedProvider(null);
    sendTextTurn('Cancel karo, koi aur dikhao');
  }, [sendTextTurn]);

  // ── End call ─────────────────────────────────────────────────────────────

  const handleEndCall = useCallback(() => {
    disconnect();
    router.back();
  }, [disconnect, router]);

  // ── Mic button state ──────────────────────────────────────────────────────

  const micBtnStyle =
    isMuted       ? styles.micBtnMuted :
    isUserSpeaking ? styles.micBtnUser :
    isGeminiSpeaking ? styles.micBtnGemini :
    styles.micBtnIdle;

  const micIcon = isMuted ? 'mic-off' : 'mic';
  const micColor = (isGeminiSpeaking || !isMuted) ? colors.primary : '#FFFFFF';
  const pulseActive = isUserSpeaking && !isMuted;
  const pulseColor = isMuted ? '#EF4444' : colors.accent;

  const isConnecting = status === 'connecting' || status === 'idle';

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F4EC" />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>

        {/* ── Header ──────────────────────────────────────────────────── */}
        <View style={styles.header}>
          {/* Empty left slot for symmetry */}
          <View style={{ width: 40 }} />

          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>🎙 Ustad G Live</Text>
            <View style={styles.statusDot}>
              <View style={[
                styles.statusDotCircle,
                { backgroundColor: STATUS_COLOR[status] || colors.textTertiary },
              ]} />
              <Text style={[
                styles.statusDotText,
                { color: STATUS_COLOR[status] || colors.textTertiary },
              ]}>
                {STATUS_LABEL[status] || status}
              </Text>
            </View>
          </View>

          {/* Close button */}
          <Pressable style={styles.headerBtn} onPress={handleEndCall}>
            <Feather name="x" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        {/* ── Scrollable content ───────────────────────────────────────── */}
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* Connecting state */}
          {isConnecting && (
            <View style={styles.connectingContainer}>
              <Animated.View style={styles.connectingIcon}>
                <LogoImage variant="icon-dark" width={36} height={36} />
              </Animated.View>
              <ActivityIndicator color={colors.accent} size="small" />
              <Text style={styles.connectingText}>Connecting to Ustad G...</Text>
              <Text style={styles.connectingSubtext}>Setting up your voice session</Text>
            </View>
          )}

          {/* Error state */}
          {errorMessage && (
            <View style={styles.errorCard}>
              <Feather name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {/* Agent steps (while processing) */}
          {agentSteps.length > 0 && (
            <AgentStepsPanel steps={agentSteps} />
          )}

          {/* Live transcript */}
          {!isConnecting && transcriptLines.length > 0 && (
            <View style={styles.transcriptCard}>
              <Text style={styles.transcriptLabel}>Live Conversation</Text>
              <LiveTranscriptView lines={transcriptLines} maxLines={6} />
            </View>
          )}

          {/* Booking confirm (shown while waiting for booking creation) */}
          {showBookingConfirm && selectedProvider && !bookingSuccess && (
            <BookingConfirmCard
              providerName={selectedProvider.business_name}
              serviceType="Service"
              location={selectedProvider.area || ''}
              time={selectedProvider.available_slots?.[0]?.start_time || 'Flexible'}
              rating={selectedProvider.rating}
              distance={selectedProvider.distance_text}
              priceMin={selectedProvider.price_min}
              priceMax={selectedProvider.price_max}
              verified={selectedProvider.verified}
              onConfirm={handleConfirmBooking}
              onCancel={handleCancelBooking}
              isLoading={isConfirming}
            />
          )}

          {/* Booking success banner */}
          {bookingSuccess && (
            <View style={styles.bookingSuccessBanner}>
              <Text style={styles.bookingSuccessEmoji}>🎉</Text>
              <Text style={styles.bookingSuccessTitle}>Booking Confirmed!</Text>
              <Text style={styles.bookingSuccessCode}>{bookingSuccess.booking_code}</Text>
              <Text style={styles.bookingSuccessDetail}>
                {bookingSuccess.provider_name} • {bookingSuccess.service_category}
              </Text>
              <Pressable
                style={styles.bookingSuccessBtn}
                onPress={() => {
                  disconnect();
                  router.back();
                  setTimeout(() => {
                    router.push({
                      pathname: '/booking-detail',
                      params: { bookingId: (bookingSuccess as any).id },
                    } as any);
                  }, 300);
                }}
              >
                <Feather name="check-circle" size={14} color="#FFFFFF" />
                <Text style={styles.bookingSuccessBtnText}>View Booking</Text>
              </Pressable>
            </View>
          )}

          {/* Provider cards */}
          {providers && providers.length > 0 && !bookingSuccess && (
            <View>
              <View style={styles.providersHeader}>
                <View style={styles.providersHeaderDot} />
                <Text style={styles.providersHeaderText}>Providers Found</Text>
                <Text style={styles.providersHeaderCount}>{providers.length} results</Text>
              </View>
              <Text style={styles.providerHint}>
                Tap "Book Now" to select a provider
              </Text>
              {providers.slice(0, 4).map((p, i) => (
                <ChatProviderCard
                  key={p.id}
                  rank={i + 1}
                  businessName={p.business_name}
                  rating={p.rating}
                  trustScore={p.trust_score}
                  distance={p.distance_text}
                  area={p.area}
                  completedJobs={p.completed_jobs}
                  responseTime={p.response_time_minutes}
                  priceMin={p.price_min}
                  priceMax={p.price_max}
                  verified={p.verified}
                  available={p.available_slots?.length > 0}
                  recommended={i === 0}
                  onViewProfile={() => {
                    router.push({
                      pathname: '/provider-detail',
                      params: { provider: JSON.stringify(p) },
                    });
                  }}
                  onBook={() => handleSelectProvider(p)}
                />
              ))}
            </View>
          )}

          {/* Empty transcript placeholder (connected, no messages yet) */}
          {!isConnecting && transcriptLines.length === 0 && !errorMessage && (
            <View style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
              <Text style={{ fontSize: 14, color: colors.textTertiary, fontWeight: '500', textAlign: 'center' }}>
                Ustad G will greet you shortly...{'\n'}
                Speak naturally in Urdu or English 🎙️
              </Text>
            </View>
          )}

          {/* Quick suggestion chips (both platforms — tap to send as text) */}
          {!isConnecting && !bookingSuccess && !providers && transcriptLines.length === 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', paddingHorizontal: spacing.md, gap: 8, marginTop: 4 }}>
              {['AC technician chahiye G-13', 'Plumber in F-10 kal subah', 'Electrician DHA'].map((chip) => (
                <Pressable
                  key={chip}
                  onPress={() => sendTextTurn(chip)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 20,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderWidth: 1,
                    borderColor: '#E5E1D8',
                  }}
                >
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>💡 {chip}</Text>
                </Pressable>
              ))}
            </View>
          )}

        </ScrollView>

        {/* ── Text Input Bar (fallback — type if you prefer) ──────────── */}
        {!isConnecting && status !== 'ended' && status !== 'error' && (
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: spacing.md,
            paddingVertical: 8,
            borderTopWidth: 1,
            borderTopColor: '#E5E1D8',
            backgroundColor: '#FFFFFF',
          }}>
            <TextInput
              value={textInput}
              onChangeText={setTextInput}
              placeholder="Type your request... e.g. AC technician G-13"
              placeholderTextColor={colors.textTertiary}
              style={{
                flex: 1,
                height: 44,
                backgroundColor: '#F7F4EC',
                borderRadius: 22,
                paddingHorizontal: 16,
                fontSize: 14,
                color: colors.textPrimary,
                marginRight: 8,
              }}
              returnKeyType="send"
              onSubmitEditing={() => {
                if (textInput.trim()) {
                  sendTextTurn(textInput.trim());
                  setTextInput('');
                }
              }}
            />
            <Pressable
              onPress={() => {
                if (textInput.trim()) {
                  sendTextTurn(textInput.trim());
                  setTextInput('');
                }
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: textInput.trim() ? colors.primary : '#E5E1D8',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Feather name="send" size={18} color={textInput.trim() ? '#FFFFFF' : colors.textTertiary} />
            </Pressable>
          </View>
        )}

        {/* ── Bottom Control Bar ───────────────────────────────────────── */}
        <View style={styles.controlBar}>

          {/* Waveform strip */}
          <View style={styles.waveformStrip}>
            <VoiceWaveform
              levels={audioLevels}
              mode={isUserSpeaking ? 'user' : isGeminiSpeaking ? 'gemini' : 'idle'}
              barCount={28}
              height={52}
            />
          </View>

          {/* Buttons row */}
          <View style={styles.controlRow}>

            {/* Mute button */}
            <View style={styles.sideBtnWrapper}>
              <Pressable
                style={[styles.sideBtn, isMuted && styles.sideBtnActive]}
                onPress={toggleMute}
              >
                <Feather
                  name={isMuted ? 'mic-off' : 'mic'}
                  size={20}
                  color={isMuted ? '#EF4444' : colors.textSecondary}
                />
              </Pressable>
              <Text style={styles.sideBtnLabel}>{isMuted ? 'Unmute' : 'Mute'}</Text>
            </View>

            {/* Central Mic Button */}
            <View style={styles.micWrapper}>
              <View style={{ position: 'relative', width: 100, height: 100, alignItems: 'center', justifyContent: 'center' }}>
                <MicPulseRings active={pulseActive} color={pulseColor} />
                <Pressable style={[styles.micBtn, micBtnStyle]} onPress={toggleMute}>
                  <Feather name={micIcon as any} size={30} color={micColor} />
                </Pressable>
              </View>
              <Text style={styles.micLabel}>
                {isMuted ? 'Muted' : isUserSpeaking ? 'Listening' : isGeminiSpeaking ? 'Speaking...' : 'Tap to mute'}
              </Text>
            </View>

            {/* End call button */}
            <View style={styles.sideBtnWrapper}>
              <Pressable style={[styles.sideBtn, { backgroundColor: '#FEF2F2' }]} onPress={handleEndCall}>
                <Feather name="phone-off" size={20} color="#EF4444" />
              </Pressable>
              <Text style={[styles.sideBtnLabel, { color: '#EF4444' }]}>End Call</Text>
            </View>

          </View>
        </View>

      </SafeAreaView>
    </View>
  );
}
