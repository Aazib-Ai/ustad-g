/**
 * AIChatScreen — LLM-Powered Agentic Service Booking Assistant
 *
 * Thin chat client: sends user messages to the server-side LLM agent,
 * renders structured responses with rich UI cards.
 *
 * ALL intelligence lives server-side (Groq LLM with tool-calling).
 * This screen only handles: rendering, voice input, location picker, animations.
 */

import React, { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { orchestrateRequest } from '../services/agent';
import { transcribeAudio } from '../services/speech';
import type { ConversationMessage, RankedProviderResult } from '../services/agent';
import { supabase } from '../lib/supabase';
import { colors, shadows } from '../theme';
import { useAuthStore } from '../store/authStore';
import LogoImage from '../components/ui/LogoImage';
import LockedHeader from '../components/ui/LockedHeader';
import AgentTraceLog from '../components/features/AgentTraceLog';
import type { TraceStep } from '../components/features/AgentTraceLog';
import AgentProgressPanel from '../components/features/AgentProgressPanel';
import type { AgentStep, AgentStepStatus, DetectedEntity } from '../components/features/AgentProgressPanel';
import ChatProviderCard from '../components/features/ChatProviderCard';
import BookingConfirmCard from '../components/features/BookingConfirmCard';
import BookingSuccessCard from '../components/features/BookingSuccessCard';
import SkeletonProviderCard from '../components/features/SkeletonProviderCard';
import LocationPickerModal from '../components/ui/LocationPickerModal';
import styles from './AIChatScreen.styles';

// ─── Types ─────────────────────────────────────────────────────────
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  suggestedActions?: string[];
  traceSteps?: TraceStep[];
  providers?: RankedProviderResult[];
  action?: { type: 'view_providers'; providers: string; sessionId: string; intent: string };
  isEmpty?: boolean;
  agentSteps?: AgentStep[];
  detectedEntities?: DetectedEntity[];
  bookingConfirm?: {
    providerName: string;
    serviceType: string;
    location: string;
    time: string;
    rating: number;
    distance?: string;
    priceMin?: number;
    priceMax?: number;
    verified: boolean;
  };
  bookingSuccess?: {
    providerName: string;
    serviceType: string;
    location: string;
    time: string;
    bookingCode: string;
    status: string;
    bookingId?: string;
  };
  /** Show shimmer skeleton cards while loading */
  isLoading?: boolean;
}

type FeatherIcon = React.ComponentProps<typeof Feather>['name'];

// Dynamic categories from DB — for quick chips only
const PARSER_CATEGORIES = [
  'AC Technician', 'Plumber', 'Electrician', 'Cleaner',
  'Mechanic', 'Carpenter', 'Painter', 'Tutor',
];

const CATEGORY_EMOJI: Record<string, string> = {
  'AC Technician': '❄️', 'Plumber': '🔧', 'Electrician': '⚡',
  'Cleaner': '🧹', 'Mechanic': '🔩', 'Carpenter': '🪵',
  'Painter': '🎨', 'Tutor': '📚',
};

const DEFAULT_QUICK_CHIPS: { label: string; icon: FeatherIcon; query: string }[] = [
  { label: 'AC Repair',    icon: 'wind',     query: 'Mujhe AC technician chahiye' },
  { label: 'Plumber',      icon: 'droplet',  query: 'Mujhe plumber chahiye' },
  { label: 'Electrician',  icon: 'zap',      query: 'Mujhe electrician chahiye' },
  { label: 'Cleaner',      icon: 'trash-2',  query: 'Mujhe cleaner chahiye' },
  { label: 'Mechanic',     icon: 'settings', query: 'Mujhe mechanic chahiye' },
  { label: 'Carpenter',    icon: 'tool',     query: 'Mujhe carpenter chahiye' },
  { label: 'Tutor',        icon: 'book-open',query: 'Mujhe tutor chahiye' },
  { label: 'Beautician',   icon: 'scissors', query: 'Mujhe beautician chahiye' },
];

const CATEGORY_ICON_MAP: Record<string, FeatherIcon> = {
  'AC Technician': 'wind', 'Plumber': 'droplet', 'Electrician': 'zap',
  'Cleaner': 'trash-2', 'Mechanic': 'settings', 'Carpenter': 'tool',
  'Painter': 'edit-2', 'Tutor': 'book-open', 'Beautician': 'scissors',
};

/**
 * Parse simple markdown (bold **text**) into React Native Text elements.
 */
function renderMarkdownText(text: string, baseStyle: any) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      return <Text key={i} style={[baseStyle, { fontWeight: '800' }]}>{inner}</Text>;
    }
    return <Text key={i} style={baseStyle}>{part}</Text>;
  });
}

// ─── Context-aware thinking labels (lightweight UX heuristic) ────
const SERVICE_HINT_WORDS = [
  'ac', 'plumber', 'electrician', 'tutor', 'cleaner', 'carpenter',
  'mechanic', 'beautician', 'repair', 'fix', 'chahiye', 'technician',
  'service', 'book', 'find', 'dhoondo', 'provider',
];
const BOOKING_HINT_WORDS = [
  'confirm', 'haan', 'yes', 'book karo', 'book kar do', 'proceed',
  'ji', 'thik hai', 'ok', 'sure', 'go ahead',
];
const SELECTION_HINT_WORDS = [
  'first', 'second', 'third', 'pehla', 'dosra', 'teesra',
  'nearest', 'best', 'closest', 'wala', '1st', '2nd', '3rd',
];

function getThinkingLabels(text: string): string[] {
  const lower = text.toLowerCase();
  if (BOOKING_HINT_WORDS.some(w => lower.includes(w))) {
    return ['Booking details confirm kar raha hoon...', 'Provider se check kar raha hoon...', 'Booking create ho rahi hai...'];
  }
  if (SELECTION_HINT_WORDS.some(w => lower.includes(w))) {
    return ['Provider select kar raha hoon...', 'Details check kar raha hoon...'];
  }
  if (SERVICE_HINT_WORDS.some(w => lower.includes(w))) {
    return ['Aapki request samajh raha hoon...', 'Providers dhoond raha hoon...', 'Best matches rank kar raha hoon...', 'Availability check kar raha hoon...'];
  }
  return ['Ustad G soch raha hai...', 'Aapki baat samajh raha hoon...'];
}

const INITIAL_MESSAGES: ChatMessage[] = [{
  id: '0',
  role: 'assistant',
  text: 'Assalam-u-Alaikum! 👋\n\nMain aapka AI Service Assistant hoon. Batayein aapko kya service chahiye — main best trusted providers dhoond kar dikhaon ga!',
  timestamp: new Date(),
  suggestedActions: PARSER_CATEGORIES,
}];

// ─── Waveform bars ────────────────────────────────────────────────
function WaveformBars({ isActive }: { isActive: boolean }) {
  const COUNT = 12;
  const anims = useRef(Array.from({ length: COUNT }, () => new Animated.Value(0.3))).current;

  useEffect(() => {
    if (!isActive) { anims.forEach((a) => a.setValue(0.3)); return; }
    const loops = anims.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 50),
          Animated.timing(anim, { toValue: 0.3 + Math.random() * 0.7, duration: 200, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.2 + Math.random() * 0.4, duration: 200, useNativeDriver: true }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [isActive]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 40, gap: 3 }}>
      {anims.map((anim, i) => (
        <Animated.View
          key={i}
          style={{
            width: 3.5, height: 24, borderRadius: 3,
            backgroundColor: colors.accent,
            transform: [{ scaleY: anim }],
          }}
        />
      ))}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────
export default function AIChatScreen() {
  const router = useRouter();
  const { session } = useAuthStore();
  const isGuest = !session;
  const flatListRef = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();

  // ── Track keyboard visibility + height ──
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardVisible(true);
        setKeyboardHeight(e.endCoordinates.height);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
      },
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardVisible(false);
        setKeyboardHeight(0);
      },
    );
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  const TAB_BAR_CLEARANCE = 64 + 16 + insets.bottom;

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [thinkingLabel, setThinkingLabel] = useState('Thinking...');
  // Track user's selected location for provider searches
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | undefined>();

  // ── Dynamic categories from DB (for quick chips only) ──
  const [dynamicCategories, setDynamicCategories] = useState<string[]>(PARSER_CATEGORIES);
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data } = await supabase
          .from('service_categories')
          .select('name')
          .eq('is_active', true);
        if (data && data.length > 0) {
          const names = data.map((c: any) => c.name);
          setDynamicCategories(names);
          // Update initial greeting chips
          setMessages((prev) => prev.map((m) =>
            m.id === '0' ? { ...m, suggestedActions: names } : m
          ));
          if (__DEV__) console.log('[AIChatScreen] Categories loaded from DB:', data.length);
        }
      } catch (e) {
        if (__DEV__) console.warn('[AIChatScreen] Category fetch failed:', e);
      }
    };
    fetchCategories();
  }, []);

  const [isRecording, setIsRecording] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'recording' | 'processing'>('idle');
  const [recordingSecs, setRecordingSecs] = useState(0);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [showMapPicker, setShowMapPicker] = useState(false);

  // Build conversation history for context
  const getHistory = useCallback(
    (): ConversationMessage[] =>
      messages.filter((m) => m.id !== '0').slice(-20).map((m) => ({ role: m.role, content: m.text })),
    [messages]
  );

  // ── Context-aware thinking label animation ──
  useEffect(() => {
    if (!isSending) return;
    let i = 0;
    const id = setInterval(() => {
      // Use stored labels from handleSend
      const labels = thinkingLabelsRef.current;
      i = (i + 1) % labels.length;
      setThinkingLabel(labels[i]);
    }, 1800);
    return () => clearInterval(id);
  }, [isSending]);

  const thinkingLabelsRef = useRef<string[]>(['Thinking...']);

  // ── Helper: add an AI reply ──
  const addAiMsg = (msg: Partial<ChatMessage>) => {
    const aiMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      text: '',
      timestamp: new Date(),
      ...msg,
    };
    setMessages((p) => [...p, aiMsg]);
  };

  // ── Helper: format location without duplicating city ──
  const formatLocation = (area?: string | null, city?: string | null): string => {
    if (!area && !city) return '';
    if (!area) return city!;
    if (!city) return area;
    if (area.toLowerCase() === city.toLowerCase()) return city;
    return `${area}, ${city}`;
  };

  // ─── Animated agent progress (shown while waiting) ──────────────
  const showLoadingProgress = (text: string) => {
    const isServiceReq = SERVICE_HINT_WORDS.some(w => text.toLowerCase().includes(w));

    if (isServiceReq) {
      // Show agent progress steps + skeleton cards
      const progressSteps: AgentStep[] = [
        { id: 'lp1', icon: 'message-circle', title: 'Understanding your request...', details: [], status: 'active' },
        { id: 'lp2', icon: 'search', title: 'Searching providers...', details: [], status: 'pending' },
        { id: 'lp3', icon: 'bar-chart-2', title: 'Ranking by trust & distance...', details: [], status: 'pending' },
      ];
      const progressMsgId = `loading-${Date.now()}`;

      setMessages((p) => [...p, {
        id: progressMsgId, role: 'assistant' as const, timestamp: new Date(),
        text: '', agentSteps: [...progressSteps], isLoading: true,
      }]);

      // Animate steps progressively
      const stepTimers = [
        setTimeout(() => {
          setMessages((prev) => prev.map((m) => {
            if (m.id !== progressMsgId || !m.agentSteps) return m;
            return { ...m, agentSteps: m.agentSteps.map((s, i) =>
              i === 0 ? { ...s, status: 'completed' as AgentStepStatus } :
              i === 1 ? { ...s, status: 'active' as AgentStepStatus } : s
            )};
          }));
        }, 600),
        setTimeout(() => {
          setMessages((prev) => prev.map((m) => {
            if (m.id !== progressMsgId || !m.agentSteps) return m;
            return { ...m, agentSteps: m.agentSteps.map((s, i) =>
              i <= 1 ? { ...s, status: 'completed' as AgentStepStatus } :
              i === 2 ? { ...s, status: 'active' as AgentStepStatus } : s
            )};
          }));
        }, 1400),
      ];

      return { progressMsgId, stepTimers };
    }

    return { progressMsgId: null, stepTimers: [] };
  };

  // ─── SEND — All intelligence delegated to server LLM ────────────
  const handleSend = async (overrideText?: string) => {
    const text = (overrideText || input).trim();
    if (!text || isSending) return;

    // Intercept map picker action
    if (text === '📍 Select from Map') {
      setShowMapPicker(true);
      return;
    }

    // Intercept View Booking navigation
    if (text === 'View Booking') {
      // Find the last booking success in messages
      const lastBooking = [...messages].reverse().find(m => m.bookingSuccess?.bookingId);
      if (lastBooking?.bookingSuccess?.bookingId) {
        router.push({
          pathname: '/booking-detail',
          params: { bookingId: lastBooking.bookingSuccess.bookingId },
        } as any);
        return;
      }
    }

    // Add user message
    const userMsg: ChatMessage = {
      id: Date.now().toString(), role: 'user', text, timestamp: new Date(),
    };
    setMessages((p) => [...p, userMsg]);
    if (!overrideText) setInput('');

    // Set context-aware thinking labels
    const labels = getThinkingLabels(text);
    thinkingLabelsRef.current = labels;
    setThinkingLabel(labels[0]);
    setIsSending(true);

    // Show animated progress (for service requests)
    const { progressMsgId, stepTimers } = showLoadingProgress(text);

    try {
      // ── Send to server LLM agent ──
      const result = await orchestrateRequest(text, userLocation, getHistory());

      // Clear step timers
      stepTimers.forEach(t => clearTimeout(t));

      // Remove loading progress message
      if (progressMsgId) {
        setMessages((prev) => prev.filter(m => m.id !== progressMsgId));
      }

      if (result.status === 'failed') {
        addAiMsg({
          text: result.message || 'Kuch galat ho gaya 😔 Dobara try karein please.',
          suggestedActions: ['Dobara try karein'],
        });
        return;
      }

      // ── Build assistant message from structured response ──
      const aiMsg: Partial<ChatMessage> = {
        text: result.message || '',
        suggestedActions: result.suggestedActions,
      };

      // Provider results
      if (result.providers && result.providers.length > 0) {
        aiMsg.providers = result.providers;
        aiMsg.action = {
          type: 'view_providers',
          providers: JSON.stringify(result.providers),
          sessionId: result.sessionId || '',
          intent: '',
        };
        // Build agent steps from server response
        if (result.agentSteps) {
          aiMsg.agentSteps = result.agentSteps.map((s, i) => ({
            id: `as-${i}`,
            icon: (i === 0 ? 'message-circle' : i === 1 ? 'search' : 'check-circle') as FeatherIcon,
            title: s.title,
            details: [],
            status: (s.status === 'completed' ? 'completed' : s.status === 'failed' ? 'failed' : 'completed') as AgentStepStatus,
          }));
        }
      }

      // Booking confirmation card
      if (result.bookingConfirm) {
        aiMsg.bookingConfirm = {
          providerName: result.bookingConfirm.providerName,
          serviceType: result.bookingConfirm.serviceType,
          location: result.bookingConfirm.location,
          time: result.bookingConfirm.time,
          rating: result.bookingConfirm.rating,
          distance: result.bookingConfirm.distance,
          priceMin: result.bookingConfirm.priceMin,
          priceMax: result.bookingConfirm.priceMax,
          verified: result.bookingConfirm.verified,
        };
      }

      // Booking success card
      if (result.booking) {
        aiMsg.bookingSuccess = {
          providerName: result.booking.provider_name,
          serviceType: result.booking.service_category,
          location: '',
          time: result.booking.time,
          bookingCode: result.booking.booking_code,
          status: result.booking.status,
          bookingId: result.booking.id,
        };
      }

      // Empty state
      if (result.providers && result.providers.length === 0) {
        aiMsg.isEmpty = true;
      }

      addAiMsg(aiMsg);
    } catch (err) {
      // Clear step timers
      stepTimers.forEach(t => clearTimeout(t));
      if (progressMsgId) {
        setMessages((prev) => prev.filter(m => m.id !== progressMsgId));
      }

      if (__DEV__) console.error('[AIChatScreen] Error:', err);
      addAiMsg({
        text: 'Kuch galat ho gaya 😔 Dobara try karein please.',
        suggestedActions: ['Dobara try karein'],
      });
    } finally {
      setIsSending(false);
    }
  };

  // ── Voice ─────────────────────────────────────────────────────
  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') { alert('Microphone permission required.'); return; }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recordingRef.current = recording;
      setIsRecording(true); setVoiceStatus('recording'); setRecordingSecs(0);
      timerRef.current = setInterval(() => setRecordingSecs((s) => s + 1), 1000);
    } catch { alert('Could not start recording.'); }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    setIsRecording(false); setVoiceStatus('processing');
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });

      if (!uri) {
        setVoiceStatus('idle'); setRecordingSecs(0);
        return;
      }

      const result = await transcribeAudio(uri);
      setVoiceStatus('idle'); setRecordingSecs(0);

      if (result.error || !result.transcript) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(), role: 'assistant',
          text: `Voice transcription failed: ${result.error || 'No speech detected'}. Please try again or type your request.`,
          timestamp: new Date(),
        }]);
        return;
      }

      handleSend(result.transcript);
    } catch (e: any) {
      setVoiceStatus('idle'); setRecordingSecs(0);
    }
  };

  const fmt = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const formatTime = (d: Date) =>
    d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // ── Render message ──────────────────────────────────────────────
  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';
    return (
      <View style={[styles.msgRow, isUser && styles.msgRowUser]}>
        {/* AI message */}
        {!isUser && (
          <View style={styles.aiGroup}>
            <View style={styles.gAvatar}>
              <LogoImage variant="icon-dark" width={26} height={26} />
              <View style={styles.gAvatarOnline} />
            </View>
            <View style={styles.bubbleWrap}>
              <View style={[styles.bubble, styles.aiBubble, shadows.sm]}>
                {/* Trace logs */}
                {item.traceSteps && item.traceSteps.length > 0 && (
                  <View style={{ marginBottom: 10 }}>
                    <AgentTraceLog steps={item.traceSteps} />
                  </View>
                )}

                {/* Animated Agent Progress Panel */}
                {item.agentSteps && item.agentSteps.length > 0 && (
                  <AgentProgressPanel
                    steps={item.agentSteps}
                    entities={item.detectedEntities}
                  />
                )}

                {/* Loading skeleton cards */}
                {item.isLoading && (
                  <View style={{ marginTop: 8 }}>
                    <SkeletonProviderCard index={0} />
                    <SkeletonProviderCard index={1} />
                  </View>
                )}

                {item.text ? <Text style={styles.aiText}>{renderMarkdownText(item.text, styles.aiText)}</Text> : null}

                {/* Booking Confirmation Card */}
                {item.bookingConfirm && (
                  <BookingConfirmCard
                    providerName={item.bookingConfirm.providerName}
                    serviceType={item.bookingConfirm.serviceType}
                    location={item.bookingConfirm.location}
                    time={item.bookingConfirm.time}
                    rating={item.bookingConfirm.rating}
                    distance={item.bookingConfirm.distance}
                    priceMin={item.bookingConfirm.priceMin}
                    priceMax={item.bookingConfirm.priceMax}
                    verified={item.bookingConfirm.verified}
                    onConfirm={() => handleSend('Haan confirm karo')}
                    onCancel={() => handleSend('Cancel karo')}
                    isLoading={isSending}
                  />
                )}

                {/* Booking Success Card */}
                {item.bookingSuccess && (
                  <BookingSuccessCard
                    providerName={item.bookingSuccess.providerName}
                    serviceType={item.bookingSuccess.serviceType}
                    location={item.bookingSuccess.location}
                    time={item.bookingSuccess.time}
                    bookingCode={item.bookingSuccess.bookingCode}
                    status={item.bookingSuccess.status}
                    onViewBooking={item.bookingSuccess.bookingId ? () => router.push({
                      pathname: '/booking-detail',
                      params: { bookingId: item.bookingSuccess!.bookingId },
                    }) : undefined}
                  />
                )}

                {/* Empty state */}
                {item.isEmpty && (
                  <View style={styles.emptyCard}>
                    <View style={styles.emptyIcon}>
                      <Feather name="map-pin" size={22} color={colors.accent} />
                    </View>
                    <Text style={styles.emptyTitle}>No Providers Available</Text>
                    <Text style={styles.emptyText}>
                      We couldn't find providers in this area right now. Try a nearby area or different service.
                    </Text>
                  </View>
                )}

                {/* Provider cards */}
                {item.providers && item.providers.length > 0 && (
                  <View>
                    {item.providers.slice(0, 4).map((p, i) => (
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
                        onViewProfile={() => router.push({
                          pathname: '/provider-detail',
                          params: { provider: JSON.stringify(p) },
                        })}
                        onBook={() => handleSend(`${p.business_name} ko book karo`)}
                      />
                    ))}
                  </View>
                )}

                {/* View all providers */}
                {item.action?.type === 'view_providers' && (
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => router.push({
                      pathname: '/provider-matching',
                      params: {
                        providers: item.action!.providers,
                        sessionId: item.action!.sessionId,
                        intent: item.action!.intent,
                      },
                    })}
                  >
                    <Text style={styles.actionBtnText}>View All Matched Providers</Text>
                    <Feather name="arrow-right" size={14} color={colors.primary} />
                  </Pressable>
                )}

                {/* Suggested actions */}
                {item.suggestedActions && item.suggestedActions.length > 0 && (
                  <View style={styles.suggestRow}>
                    {item.suggestedActions.map((a, i) => (
                      <Pressable key={i} style={styles.chip} onPress={() => handleSend(a)}>
                        {CATEGORY_EMOJI[a] && (
                          <Text style={{ fontSize: 14 }}>{CATEGORY_EMOJI[a]}</Text>
                        )}
                        <Text style={styles.chipText}>{a}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
              <Text style={styles.msgTime}>{formatTime(item.timestamp)}</Text>
            </View>
          </View>
        )}

        {/* User message */}
        {isUser && (
          <View>
            <View style={[styles.bubble, styles.userBubble]}>
              <Text style={styles.userText}>{item.text}</Text>
            </View>
            <Text style={[styles.msgTime, { textAlign: 'right' }]}>{formatTime(item.timestamp)}</Text>
          </View>
        )}
      </View>
    );
  };

  // Build dynamic quick chips from DB categories
  const quickChips = useMemo(() => {
    if (dynamicCategories.length > 0 && dynamicCategories !== PARSER_CATEGORIES) {
      return dynamicCategories.map(name => ({
        label: name,
        icon: (CATEGORY_ICON_MAP[name] || 'grid') as FeatherIcon,
        query: `Mujhe ${name} chahiye`,
      }));
    }
    return DEFAULT_QUICK_CHIPS;
  }, [dynamicCategories]);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Header ─────────────────────────────────────────── */}
      <SafeAreaView style={styles.headerSafe} edges={['top']}>
        <LockedHeader
          title="Service Assistant"
          subtitle="AI-powered • Find & book trusted providers"
        />
      </SafeAreaView>

      {isGuest ? (
        /* ═══ GUEST VIEW ═══════════════════════════════════════ */
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingBottom: 80 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: '#FFF8E1', alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 1.5, borderColor: '#FFE082' }}>
            <Feather name="message-circle" size={32} color={colors.accent} />
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginBottom: 8, textAlign: 'center' }}>Sign in to chat</Text>
          <Text style={{ fontSize: 14, fontWeight: '500', color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 28 }}>Create an account or sign in to use our AI assistant for booking services.</Text>
          <Pressable
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, width: '80%', marginBottom: 10, ...shadows.md }}
            onPress={() => router.push('/(auth)/login')}
          >
            <Feather name="log-in" size={15} color={colors.textOnPrimary} />
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.textOnPrimary }}>Sign In</Text>
          </Pressable>
          <Pressable
            style={{ alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderRadius: 999, paddingVertical: 14, width: '80%', borderWidth: 1, borderColor: colors.border }}
            onPress={() => router.push('/(auth)/register')}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary }}>Create Account</Text>
          </Pressable>
        </View>
      ) : (
      /* ═══ AUTHENTICATED CHAT ═════════════════════════════════ */
      <View style={styles.flex}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={[
            styles.msgList,
            { paddingBottom: 16 },
          ]}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={
            <>
              {(voiceStatus === 'recording' || voiceStatus === 'processing') && (
                <View style={[styles.voiceCard, shadows.sm]}>
                  <WaveformBars isActive={voiceStatus === 'recording'} />
                  <Text style={styles.voiceLabel}>
                    {voiceStatus === 'processing' ? '✨ Transcribing...' : '🎙 Listening...'}
                  </Text>
                  {voiceStatus === 'recording' && (
                    <Text style={styles.voiceTimer}>{fmt(recordingSecs)}</Text>
                  )}
                </View>
              )}
              {isSending && (
                <View style={styles.thinkingRow}>
                  <View style={styles.gAvatar}>
                    <LogoImage variant="icon-dark" width={26} height={26} />
                    <View style={styles.gAvatarOnline} />
                  </View>
                  <View style={[styles.thinkingBubble, shadows.sm]}>
                    <ActivityIndicator size="small" color={colors.accent} />
                    <Text style={styles.thinkingText}>{thinkingLabel}</Text>
                  </View>
                </View>
              )}
            </>
          }
        />

        {/* ── Quick chips (always visible, DB-driven) ─────── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickChipsScroll}
          style={styles.quickChipsBar}
          keyboardShouldPersistTaps="handled"
        >
          {quickChips.map((c) => (
            <Pressable
              key={c.label}
              style={({ pressed }) => [
                styles.quickChip,
                pressed && styles.quickChipActive,
              ]}
              onPress={() => handleSend(c.query)}
              disabled={isSending}
            >
              <Feather name={c.icon} size={12} color={colors.accent} />
              <Text style={styles.quickChipText}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* ── Input bar ──────────────────────────────────── */}
        <View style={[
          styles.inputBarOuter,
          {
            paddingBottom: keyboardVisible ? 8 : TAB_BAR_CLEARANCE,
            marginBottom: keyboardVisible ? keyboardHeight + 20 : 0,
          },
        ]}>
          <View style={styles.inputRow}>
            <View style={[styles.inputWrapper, inputFocused && styles.inputWrapperFocused]}>
              <TextInput
                style={styles.input}
                placeholder={voiceStatus === 'recording' ? '🎙 Listening...' : 'Ask to find or book a service…'}
                placeholderTextColor={colors.textTertiary}
                value={input}
                onChangeText={setInput}
                multiline
                maxLength={500}
                editable={!isSending && voiceStatus !== 'recording'}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                onSubmitEditing={() => handleSend()}
                returnKeyType="send"
              />
              <Pressable
                style={[styles.sendBtn, (!input.trim() || isSending) && styles.sendBtnOff]}
                onPress={() => handleSend()}
                disabled={!input.trim() || isSending}
              >
                <Feather
                  name="send"
                  size={16}
                  color={(!input.trim() || isSending) ? colors.textTertiary : colors.primary}
                />
              </Pressable>
            </View>

            <Pressable
              style={[styles.micBtn, isRecording && styles.micBtnRecording]}
              onPress={isRecording ? stopRecording : startRecording}
              disabled={isSending || voiceStatus === 'processing'}
            >
              {voiceStatus === 'processing'
                ? <ActivityIndicator size="small" color="#FFF" />
                : <Feather
                    name={isRecording ? 'square' : 'mic'}
                    size={19}
                    color="#FFFFFF"
                  />
              }
            </Pressable>
          </View>
        </View>
      </View>
      )}

      {/* ── Map Picker Modal ── */}
      <LocationPickerModal
        visible={showMapPicker}
        onClose={() => setShowMapPicker(false)}
        onSave={({ area, city, latitude, longitude }) => {
          setShowMapPicker(false);

          const locationName = formatLocation(area, city);

          // Save location for provider searches
          if (latitude && longitude) {
            setUserLocation({ lat: latitude, lng: longitude });
          }

          // Show as user message
          setMessages((p) => [...p, {
            id: Date.now().toString(), role: 'user' as const,
            text: `📍 ${locationName}`, timestamp: new Date(),
          }]);

          // Send location as a message to the LLM — it will know what to do
          handleSend(`My location is ${locationName}`);
        }}
      />
    </View>
  );
}
