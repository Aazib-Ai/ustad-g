/**
 * AIChatScreen — Premium AI Service Booking Assistant
 *
 * Features:
 * - Smart conversational flow with intent detection
 * - Live agent workflow trace logs
 * - Inline provider result cards
 * - Quick-action chips
 * - Premium floating input bar with mic + send
 * - Out-of-context handling
 * - Step-by-step missing-field collection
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
import LocationPickerModal from '../components/ui/LocationPickerModal';
import {
  createInitialBookingState,
  parseProviderSelection,
  parseConfirmation,
  isBookingRelatedMessage,
  executeBooking,
  createDebugLog,
} from '../services/agentBookingFlow';
import type { BookingFlowState } from '../services/agentBookingFlow';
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
  /** Animated agent progress steps */
  agentSteps?: AgentStep[];
  detectedEntities?: DetectedEntity[];
  /** Booking confirmation card data */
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
  /** Booking success card data */
  bookingSuccess?: {
    providerName: string;
    serviceType: string;
    location: string;
    time: string;
    bookingCode: string;
    status: string;
    bookingId?: string;
  };
}

type FeatherIcon = React.ComponentProps<typeof Feather>['name'];

// Category names for intent-parsing fallback only — actual UI list fetched from DB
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
  { label: 'AC Repair',    icon: 'wind',     query: 'AC Technician' },
  { label: 'Plumber',      icon: 'droplet',  query: 'Plumber' },
  { label: 'Electrician',  icon: 'zap',      query: 'Electrician' },
  { label: 'Cleaner',      icon: 'trash-2',  query: 'Cleaner' },
  { label: 'Mechanic',     icon: 'settings', query: 'Mechanic' },
  { label: 'Carpenter',    icon: 'tool',     query: 'Carpenter' },
  { label: 'Tutor',        icon: 'book-open',query: 'Tutor' },
  { label: 'Beautician',   icon: 'scissors', query: 'Beautician' },
];

// Map category names to Feather icons
const CATEGORY_ICON_MAP: Record<string, FeatherIcon> = {
  'AC Technician': 'wind', 'Plumber': 'droplet', 'Electrician': 'zap',
  'Cleaner': 'trash-2', 'Mechanic': 'settings', 'Carpenter': 'tool',
  'Painter': 'edit-2', 'Tutor': 'book-open', 'Beautician': 'scissors',
};

/**
 * Parse simple markdown (bold **text** and italic _text_) into React Native Text elements.
 * Strips markdown symbols and renders them as styled text.
 */
function renderMarkdownText(text: string, baseStyle: any) {
  if (!text) return null;
  // Split on **bold** patterns
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    // Bold: **text**
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      return <Text key={i} style={[baseStyle, { fontWeight: '800' }]}>{inner}</Text>;
    }
    return <Text key={i} style={baseStyle}>{part}</Text>;
  });
}

// ─── Client-side intent detection ────────────────────────────────
const SERVICE_KEYWORDS: Record<string, string[]> = {
  'AC Technician':  ['ac', 'ac technician', 'ac repair', 'air conditioner', 'cooling', 'hvac', 'split ac',
    'ac nahi chal raha', 'ac band', 'ac gas', 'ac leak', 'thanda nahi', 'ac se awaz',
    'ac drip', 'ac garam', 'cooling problem', 'ac service'],
  'Plumber':        ['plumber', 'plumbing', 'pipe', 'tap', 'leak', 'drain', 'bathroom fitting',
    'pani nahi aa raha', 'nalkay', 'pipe leak', 'toilet', 'gutter', 'washroom',
    'pani band', 'flush', 'shower', 'geezer', 'water heater', 'pipe toot'],
  'Electrician':    ['electrician', 'electric', 'wiring', 'switch', 'circuit', 'power', 'light', 'bijli',
    'bijli nahi aa rahi', 'light band', 'short circuit', 'fan nahi chal raha',
    'plug', 'socket', 'mcb trip', 'bijli ka masla', 'wire', 'bulb'],
  'Painter':        ['painter', 'painting', 'paint', 'wall paint', 'rang',
    'deewar', 'wall crack', 'rang karna', 'color', 'distemper', 'putty'],
  'Carpenter':      ['carpenter', 'carpentry', 'furniture', 'wood', 'door', 'cabinet', 'lakri',
    'darwaza', 'almari', 'shelf', 'table', 'chair', 'bed repair', 'wood work',
    'kitchen cabinet', 'wardrobe'],
  'Cleaner':        ['cleaner', 'cleaning', 'clean', 'maid', 'safai', 'house cleaning', 'deep clean',
    'ghar ki safai', 'office cleaning', 'sofa cleaning', 'carpet', 'pest control'],
  'Mechanic':       ['mechanic', 'car', 'bike', 'vehicle', 'engine', 'motor', 'gaari',
    'gaari kharab', 'car repair', 'bike repair', 'puncture', 'oil change',
    'brake', 'tyre', 'battery', 'start nahi ho rahi', 'denting'],
  'Tutor':          ['tutor', 'teacher', 'tuition', 'teaching', 'padhai',
    'teacher chahiye', 'math', 'science', 'english', 'home tutor',
    'coaching', 'class', 'parhai'],
};

// ── Greeting detection ──
const GREETING_PATTERNS = [
  /^(hey|hi|hello|salam|assalam|as-?salamu?|salam-?u?-?alaikum|aoa|asc)[\s!.,]*$/i,
  /^(kya hal|kaise ho|sup|yo|hola|good morning|good evening)[\s!.,]*$/i,
];

const LOCATION_KEYWORDS: string[] = [
  'g-13', 'g-11', 'g-10', 'g-9', 'g-8', 'g-7', 'g-6',
  'f-10', 'f-11', 'f-8', 'f-7', 'f-6',
  'i-8', 'i-10', 'i-14', 'i-9',
  'e-11', 'e-7',
  'blue area', 'bahria town', 'dha', 'rawalpindi', 'saddar',
  'satellite town', 'sargodha', 'lahore', 'karachi', 'islamabad',
  'peshawar', 'faisalabad', 'multan', 'sialkot', 'gujranwala',
  'pwd', 'johar town', 'model town', 'gulberg', 'defence',
  'clifton', 'nazimabad', 'north nazimabad', 'korangi',
];

function detectCategory(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [category, keywords] of Object.entries(SERVICE_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) return category;
  }
  return null;
}

function detectLocation(text: string): string | null {
  const lower = text.toLowerCase();
  for (const loc of LOCATION_KEYWORDS) {
    if (lower.includes(loc)) {
      // Capitalize first letter of each word
      return loc.replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }
  return null;
}

const OUT_OF_CONTEXT_PATTERNS = [
  /politic/i, /weather/i, /news/i, /joke/i, /story/i,
  /who are you/i, /what are you/i, /game/i, /movie/i,
  /song/i, /cricket/i, /football/i, /recipe/i, /cook/i,
];

function isServiceRelated(text: string): boolean {
  const lower = text.toLowerCase();
  const serviceWords = ['find', 'book', 'need', 'want', 'looking', 'chahiye', 'chahye',
    'technician', 'service', 'provider', 'repair', 'fix', 'install', 'help',
    'karo', 'karwao', 'bulao', 'bhejo', 'milao', 'dhoondo', 'available',
    ...Object.values(SERVICE_KEYWORDS).flat(),
    ...LOCATION_KEYWORDS,
  ];
  return serviceWords.some((w) => lower.includes(w));
}

function isOutOfContext(text: string): boolean {
  return OUT_OF_CONTEXT_PATTERNS.some((p) => p.test(text)) && !isServiceRelated(text);
}

// ── Time detection ──
const TIME_KEYWORDS: Record<string, string> = {
  'aaj subah': 'Today Morning', 'aaj dopahar': 'Today Afternoon',
  'aaj shaam': 'Today Evening', 'aaj raat': 'Tonight',
  'kal subah': 'Tomorrow Morning', 'kal dopahar': 'Tomorrow Afternoon',
  'kal shaam': 'Tomorrow Evening',
  'today morning': 'Today Morning', 'today afternoon': 'Today Afternoon',
  'today evening': 'Today Evening', 'tonight': 'Tonight',
  'tomorrow morning': 'Tomorrow Morning', 'tomorrow afternoon': 'Tomorrow Afternoon',
  'tomorrow evening': 'Tomorrow Evening', 'tomorrow': 'Tomorrow',
  'today': 'Today', 'aaj': 'Today', 'kal': 'Tomorrow',
  'abhi': 'Now', 'right now': 'Now', 'now': 'Now', 'asap': 'ASAP',
  'jaldi': 'ASAP', 'urgent': 'ASAP',
  'morning': 'Morning', 'afternoon': 'Afternoon', 'evening': 'Evening',
  'subah': 'Morning', 'dopahar': 'Afternoon', 'shaam': 'Evening',
};

function detectTime(text: string): string | null {
  const lower = text.toLowerCase();
  // Check longer phrases first (e.g., "aaj subah" before "aaj")
  const sorted = Object.keys(TIME_KEYWORDS).sort((a, b) => b.length - a.length);
  for (const key of sorted) {
    if (lower.includes(key)) return TIME_KEYWORDS[key];
  }
  return null;
}

interface ConversationContext {
  category: string | null;
  location: string | null;        // formatted: "area, city" or just "city"
  time: string | null;
  // Extended booking draft fields
  area: string | null;            // raw area from location picker
  city: string | null;            // raw city from location picker
  latitude: number | null;
  longitude: number | null;
  originalUserPrompt: string | null;
  language: string | null;        // 'Roman Urdu' | 'Urdu' | 'English'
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

// ─── Build trace steps ──────────────────────────────────────────────
function buildTraceSteps(result: any): TraceStep[] {
  const steps: TraceStep[] = [];
  const hasCat = result.intent?.serviceType;
  const hasLoc = result.intent?.area || result.intent?.city;
  const hasProviders = result.providers?.length > 0;

  steps.push({
    id: '1', icon: 'message-circle', status: 'done',
    label: 'Understanding your request...',
  });

  if (hasCat) {
    steps.push({
      id: '2', icon: 'tag', status: 'done',
      label: `Service detected: ${result.intent.serviceType}`,
    });
  }

  if (hasLoc) {
    steps.push({
      id: '3', icon: 'map-pin', status: 'done',
      label: `Location: ${[result.intent.area, result.intent.city].filter(Boolean).join(', ')}`,
    });
  }

  if (hasCat && hasLoc) {
    steps.push({
      id: '4', icon: 'search', status: 'done',
      label: 'Searching nearby providers...',
    });
    steps.push({
      id: '5', icon: 'bar-chart-2', status: 'done',
      label: 'Ranking by trust, rating & distance...',
    });
  }

  if (hasProviders) {
    steps.push({
      id: '6', icon: 'check-circle', status: 'done',
      label: `${result.providers.length} provider${result.providers.length > 1 ? 's' : ''} found`,
    });
  } else if (hasCat && hasLoc) {
    steps.push({
      id: '6', icon: 'alert-circle', status: 'error',
      label: 'No providers available in this area',
    });
  }

  return steps;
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

  // Bottom padding: when keyboard closed, need space for floating tab bar
  // tab bar height (64) + bottom margin (16) + safe area
  const TAB_BAR_CLEARANCE = 64 + 16 + insets.bottom;

  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [thinkingLabel, setThinkingLabel] = useState('Thinking...');

  // ── Dynamic categories from DB (single source of truth for UI) ──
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
          // Also update the initial greeting message's chips
          setMessages((prev) => prev.map((m) =>
            m.id === '0' ? { ...m, suggestedActions: names } : m
          ));
          if (__DEV__) console.log('[AIChatScreen] Categories loaded from DB:', data.length);
        }
      } catch (e) {
        if (__DEV__) console.warn('[AIChatScreen] Category fetch failed, using parser fallback:', e);
      }
    };
    fetchCategories();
  }, []);

  // ── Conversation context / booking draft (remembers collected fields) ──
  const EMPTY_CTX: ConversationContext = {
    category: null, location: null, time: null,
    area: null, city: null, latitude: null, longitude: null,
    originalUserPrompt: null, language: null,
  };
  const convCtx = useRef<ConversationContext>({ ...EMPTY_CTX });

  // ── Booking flow state (tracks provider selection + confirmation) ──
  const bookingFlow = useRef<BookingFlowState>(createInitialBookingState());

  const [isRecording, setIsRecording] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'recording' | 'processing'>('idle');
  const [recordingSecs, setRecordingSecs] = useState(0);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [showMapPicker, setShowMapPicker] = useState(false);

  const getHistory = useCallback(
    (): ConversationMessage[] =>
      messages.filter((m) => m.id !== '0').slice(-10).map((m) => ({ role: m.role, content: m.text })),
    [messages]
  );

  // ── Thinking label animation ──
  useEffect(() => {
    if (!isSending) return;
    const labels = [
      'Aapki request samajh raha hoon...',
      'Service category detect kar raha hoon...',
      'Location resolve kar raha hoon...',
      'Providers dhoond raha hoon...',
      'Best matches rank kar raha hoon...',
    ];
    let i = 0;
    const id = setInterval(() => {
      i = (i + 1) % labels.length;
      setThinkingLabel(labels[i]);
    }, 1800);
    return () => clearInterval(id);
  }, [isSending]);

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

  // ── Central missing-slots checker (single source of truth) ──
  const getMissingSlots = (draft: ConversationContext): string[] => {
    const missing: string[] = [];
    if (!draft.category) missing.push('service');
    if (!draft.time) missing.push('time');
    const hasLocation = draft.location || draft.area || draft.city ||
      (draft.latitude != null && draft.longitude != null);
    if (!hasLocation) missing.push('location');
    return missing;
  };

  // ── Ask only for what's actually missing (never generic) ──
  const askForMissingSlots = (draft: ConversationContext): void => {
    const missing = getMissingSlots(draft);

    if (__DEV__) {
      console.log('[SlotGuard] before_assistant_response:', {
        bookingDraft: { ...draft },
        missingSlots: missing,
        nextAction: missing.length === 0 ? 'search_providers' : `ask_${missing[0]}`,
        shouldAskQuestion: missing.length > 0,
      });
    }

    if (missing.length === 0) {
      // ALL slots filled → search immediately, don't ask anything
      runProviderSearch(draft.category!, draft.location!, draft.time!);
      return;
    }

    // Ask only for the FIRST missing slot
    if (missing.includes('service')) {
      addAiMsg({
        text: draft.location
          ? `📍 Location confirmed: **${draft.location}**\n\nKaunsi service chahiye aapko?`
          : 'Kaunsi service chahiye aapko? Neeche se select karein:',
        suggestedActions: dynamicCategories,
      });
    } else if (missing.includes('location')) {
      addAiMsg({
        text: draft.time
          ? `**${draft.category}** ke liye **${draft.time}** — aap kis area mein hain? Map se select karein ya area ka naam likhein:`
          : `**${draft.category}** ke liye best providers dhoondta hoon 📍\n\nAap kis area mein hain? Map se select karein ya area ka naam likhein:`,
        suggestedActions: ['📍 Select from Map'],
      });
    } else if (missing.includes('time')) {
      addAiMsg({
        text: `**${draft.category}** — **${draft.location}** mein dhoond raha hoon 👍\n\nKab chahiye aapko service?`,
        suggestedActions: ['Abhi / ASAP', 'Aaj subah', 'Aaj shaam', 'Kal subah', 'Kal dopahar'],
      });
    }
  };

  // ─── Internal provider search (no user message created) ─────────
  // IMPORTANT: This function is ONLY called when all 3 slots are filled.
  // If the backend returns a clarification, we must NOT pass it through —
  // we treat it as "no providers found" since our local draft is complete.
  const runProviderSearch = async (category: string, location: string, time: string) => {
    // Guard: double-check slots are filled (should always be true)
    if (!category || !location || !time) {
      if (__DEV__) console.warn('[runProviderSearch] Called with missing slots — aborting.', { category, location, time });
      askForMissingSlots(convCtx.current);
      return;
    }

    setIsSending(true);
    setThinkingLabel('Aapki request samajh raha hoon...');

    // Build animated progress steps
    const progressStepsData: AgentStep[] = [
      { id: 'p1', icon: 'message-circle', title: 'Understanding your request...', details: [], status: 'active' },
      { id: 'p2', icon: 'tag', title: `Detecting service: ${category}`, details: [], status: 'pending' },
      { id: 'p3', icon: 'map-pin', title: `Checking location: ${location}`, details: ['Searching area', 'Calculating nearby areas'], status: 'pending' },
      { id: 'p4', icon: 'search', title: 'Searching verified providers...', details: ['Looking for active providers', 'Filtering by availability', 'Removing unavailable'], status: 'pending' },
      { id: 'p5', icon: 'bar-chart-2', title: 'Ranking best matches...', details: ['Sorting by distance', 'Checking rating', 'Checking completed jobs', 'Checking response time'], status: 'pending' },
      { id: 'p6', icon: 'check-circle', title: 'Showing best providers...', details: [], status: 'pending' },
    ];
    const detectedEntities: DetectedEntity[] = [
      { label: 'Service', value: category, icon: 'tool' },
      { label: 'Location', value: location, icon: 'map-pin' },
      { label: 'Time', value: time, icon: 'clock' },
      { label: 'Language', value: convCtx.current.language || 'Roman Urdu', icon: 'globe' },
    ];

    const progressMsgId = (Date.now() + 1).toString();
    setMessages((p) => [...p, {
      id: progressMsgId, role: 'assistant' as const, timestamp: new Date(),
      text: '', agentSteps: [...progressStepsData], detectedEntities,
    }]);

    const animateStep = (stepIdx: number, status: AgentStepStatus) => {
      setMessages((prev) => prev.map((m) => {
        if (m.id !== progressMsgId || !m.agentSteps) return m;
        const updated = m.agentSteps.map((s, i) =>
          i === stepIdx ? { ...s, status } : i < stepIdx ? { ...s, status: 'completed' as AgentStepStatus } : s
        );
        return { ...m, agentSteps: updated };
      }));
    };

    await new Promise((r) => setTimeout(r, 400));
    animateStep(0, 'completed'); animateStep(1, 'active');
    await new Promise((r) => setTimeout(r, 500));
    animateStep(1, 'completed'); animateStep(2, 'active');
    await new Promise((r) => setTimeout(r, 600));
    animateStep(2, 'completed'); animateStep(3, 'active');

    // Internal search query — never shown to user
    const internalQuery = `Find ${category} in ${location} for ${time}`;
    if (__DEV__) {
      console.log('[AgentSearch] Internal query (hidden from user):', {
        internalSearchQuery: internalQuery,
        visibleToUser: false,
        bookingDraft: { service: category, location, time },
        missingSlots: [],
        providerSearchSource: 'real_database',
      });
    }

    try {
      const result = await orchestrateRequest(internalQuery, undefined, getHistory());
      let aiMsg: ChatMessage;
      let shouldResetCtx = false;

      if (__DEV__) {
        console.log('[AgentSearch] Backend response:', {
          status: result.status,
          providerCount: result.providers?.length || 0,
          hasClarification: !!result.clarificationQuestion,
          clarification: result.clarificationQuestion,
          suggestedActions: result.suggestedActions,
        });
      }

      animateStep(3, 'completed'); animateStep(4, 'active');
      await new Promise((r) => setTimeout(r, 500));
      animateStep(4, 'completed'); animateStep(5, 'active');
      await new Promise((r) => setTimeout(r, 400));

      if (result.providers?.length) {
        // ── Providers found (regardless of status) ──
        animateStep(5, 'completed');
        setMessages((prev) => prev.map((m) => {
          if (m.id !== progressMsgId || !m.agentSteps) return m;
          const updated = m.agentSteps.map((s, i) =>
            i === 5 ? { ...s, status: 'completed' as AgentStepStatus, title: `${result.providers!.length} providers found` } : { ...s, status: 'completed' as AgentStepStatus }
          );
          return { ...m, agentSteps: updated };
        }));

        const traceSteps = buildTraceSteps(result);
        const topProviders = result.providers.slice(0, 4);

        bookingFlow.current = {
          ...createInitialBookingState(),
          lastProviders: topProviders,
          stage: 'awaiting_selection',
          parsedIntent: { serviceType: category, location, time, originalPrompt: internalQuery },
        };

        aiMsg = {
          id: (Date.now() + 2).toString(), role: 'assistant', timestamp: new Date(),
          text: `🎉 **${location}** mein **${topProviders.length}** trusted **${category}** mil gaye hain!\n\nKaunsa provider book karna chahein ge? Aap **first, second, third** ya provider ka naam bol saktay hain.`,
          traceSteps, providers: topProviders,
          action: { type: 'view_providers', providers: JSON.stringify(result.providers), sessionId: result.sessionId || '', intent: JSON.stringify(result.intent || {}) },
          suggestedActions: ['First wala book karo', 'Best rated wala', 'Nearest wala'],
        };
        shouldResetCtx = true;
      } else {
        // ── No providers found OR backend returned clarification ──
        // Since we have ALL slots filled, we NEVER ask "what service/where/when"
        // Instead, show a proper no-providers message
        animateStep(5, 'failed');

        if (__DEV__ && result.clarificationQuestion) {
          console.warn('[AgentSearch] Backend returned clarification but all slots are filled — suppressing:', {
            suppressed: result.clarificationQuestion,
            suppressedActions: result.suggestedActions,
            reason: 'All 3 required slots (service, location, time) are already filled locally.',
          });
        }

        const traceSteps = buildTraceSteps(result);
        aiMsg = {
          id: (Date.now() + 2).toString(), role: 'assistant', timestamp: new Date(),
          text: `Maaf kijiye 😔 **${location}** mein **${category}** abhi available nahi hain **${time}** ke liye.\n\nDoosra area ya time try karein?`,
          traceSteps: traceSteps.length > 0 ? traceSteps : undefined,
          isEmpty: true,
          suggestedActions: ['Doosra area try karein', 'Doosra time', 'Doosri service'],
        };
        shouldResetCtx = true;
        bookingFlow.current = createInitialBookingState();
      }

      setMessages((p) => [...p, aiMsg]);
      if (shouldResetCtx) convCtx.current = { ...EMPTY_CTX };
    } catch (err) {
      if (__DEV__) console.error('[AgentSearch] Error:', err);
      animateStep(3, 'failed');
      setMessages((p) => [...p, {
        id: (Date.now() + 2).toString(), role: 'assistant', timestamp: new Date(),
        text: 'Kuch galat ho gaya 😔 Dobara try karein please.',
        suggestedActions: ['Dobara try karein'],
      }]);
    } finally {
      setIsSending(false);
    }
  };

  // ── Send — smart conversational flow (Roman Urdu + English) ──
  const handleSend = async (overrideText?: string) => {
    const text = (overrideText || input).trim();
    if (!text || isSending) return;

    // Intercept map picker action
    if (text === '📍 Select from Map') {
      setShowMapPicker(true);
      return;
    }

    // Intercept View Booking action
    if (text === 'View Booking' && bookingFlow.current.bookingResult?.id) {
      router.push({
        pathname: '/booking-detail',
        params: { bookingId: bookingFlow.current.bookingResult.id },
      } as any);
      return;
    }

    // Reset booking flow on "Book Another Service"
    if (text === 'Book Another Service') {
      bookingFlow.current = createInitialBookingState();
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(), role: 'user', text, timestamp: new Date(),
    };
    setMessages((p) => [...p, userMsg]);
    if (!overrideText) setInput('');

    // ── Booking Flow Intercept: Provider Selection ──
    if (bookingFlow.current.stage === 'awaiting_selection' && isBookingRelatedMessage(text)) {
      const selection = parseProviderSelection(text, bookingFlow.current.lastProviders);
      if (selection) {
        bookingFlow.current.selectedProvider = selection.provider;
        bookingFlow.current.selectionMethod = selection.selectionMethod;
        bookingFlow.current.stage = 'awaiting_confirmation';
        const intent = bookingFlow.current.parsedIntent;
        addAiMsg({
          text: `You are booking **${selection.provider.business_name}** for **${intent?.serviceType || 'service'}** ${intent?.time?.toLowerCase() || ''} in **${intent?.location || ''}**. Should I confirm this booking?`,
          bookingConfirm: {
            providerName: selection.provider.business_name,
            serviceType: intent?.serviceType || '',
            location: intent?.location || '',
            time: intent?.time || '',
            rating: selection.provider.rating,
            distance: selection.provider.distance_text,
            priceMin: selection.provider.price_min,
            priceMax: selection.provider.price_max,
            verified: selection.provider.verified,
          },
          suggestedActions: ['Haan confirm', 'Cancel'],
        });
        if (__DEV__) console.log('[AgentBookingFlow]', createDebugLog('chat', bookingFlow.current, ['selection']));
        return;
      }
    }

    // ── Booking Flow Intercept: Confirmation ──
    if (bookingFlow.current.stage === 'awaiting_confirmation') {
      const confirmation = parseConfirmation(text);
      if (confirmation === 'confirm' && bookingFlow.current.selectedProvider && bookingFlow.current.parsedIntent) {
        bookingFlow.current.stage = 'booking';
        setIsSending(true);
        setThinkingLabel('Booking create ho raha hai...');
        try {
          const result = await executeBooking({
            provider: bookingFlow.current.selectedProvider,
            serviceType: bookingFlow.current.parsedIntent.serviceType,
            location: bookingFlow.current.parsedIntent.location,
            time: bookingFlow.current.parsedIntent.time,
            originalPrompt: bookingFlow.current.parsedIntent.originalPrompt,
          });
          if (result.success && result.booking) {
            bookingFlow.current.stage = 'done';
            bookingFlow.current.bookingResult = result.booking;
            addAiMsg({
              text: result.booking.status === 'confirmed'
                ? `Your booking with **${result.booking.provider_name}** is confirmed for ${bookingFlow.current.parsedIntent.time.toLowerCase()}! 🎉`
                : `Your booking request has been sent to **${result.booking.provider_name}**. You will be notified once the provider confirms.`,
              bookingSuccess: {
                providerName: result.booking.provider_name,
                serviceType: result.booking.service_category,
                location: bookingFlow.current.parsedIntent.location,
                time: bookingFlow.current.parsedIntent.time,
                bookingCode: result.booking.booking_code,
                status: result.booking.status,
                bookingId: result.booking.id,
              },
              suggestedActions: ['View Booking', 'Book Another Service'],
            });
          } else {
            bookingFlow.current.stage = 'awaiting_selection';
            addAiMsg({
              text: result.error || 'Booking create nahi ho saka 😔 Kya aap doosra provider try karna chahein ge?',
              suggestedActions: ['Doosra provider', 'Cancel'],
            });
          }
        } catch {
          bookingFlow.current.stage = 'error';
          addAiMsg({ text: 'Booking mein error aa gaya 😔 Dobara try karein.', suggestedActions: ['Dobara try karein'] });
        } finally {
          setIsSending(false);
        }
        if (__DEV__) console.log('[AgentBookingFlow]', createDebugLog('chat', bookingFlow.current, ['booking']));
        return;
      } else if (confirmation === 'cancel') {
        bookingFlow.current.stage = 'awaiting_selection';
        bookingFlow.current.selectedProvider = null;
        addAiMsg({
          text: 'Booking cancel kar diya. Kya aap doosra provider select karna chahein ge? Aap first, second, third ya provider ka naam bol saktay hain.',
          suggestedActions: ['First wala', 'Second wala', 'Best rated wala', 'Nearest wala'],
        });
        return;
      }
    }

    // ── Step 0: Greeting → show all 8 categories ──
    const isGreeting = GREETING_PATTERNS.some((pat) => pat.test(text.trim()));
    if (isGreeting) {
      addAiMsg({
        text: 'Walaikum Assalam! 👋\n\nBatayein aapko kya kaam karwana hai? Neeche se select karein ya apni problem detail mein likhein:',
        suggestedActions: dynamicCategories,
      });
      return;
    }

    // ── Step 0b: Out-of-context check ──
    if (isOutOfContext(text)) {
      addAiMsg({
        text: 'Main aapka service booking assistant hoon 😊 Main AC repair, plumber, electrician, cleaner aur bohot si services mein help kar sakta hoon.\n\nBatayein kya service chahiye?',
        suggestedActions: dynamicCategories,
      });
      return;
    }

    // ── Step 1: Extract ALL entities from this message ──
    const newCat = detectCategory(text);
    const newLoc = detectLocation(text);
    const newTime = detectTime(text);
    if (newCat) convCtx.current.category = newCat;
    if (newLoc) convCtx.current.location = newLoc;
    if (newTime) convCtx.current.time = newTime;

    // Store original user prompt and detect language (only on first entity-bearing message)
    if ((newCat || newLoc || newTime) && !convCtx.current.originalUserPrompt) {
      convCtx.current.originalUserPrompt = text;
      // Simple language detection
      const hasUrduScript = /[\u0600-\u06FF]/.test(text);
      const hasRomanUrdu = /\b(chahiye|chahye|karo|karwao|bulao|mujhe|mein|hoon|hai|wala|wali|subah|shaam|dopahar|kal|aaj)\b/i.test(text);
      convCtx.current.language = hasUrduScript ? 'Urdu' : hasRomanUrdu ? 'Roman Urdu' : 'English';
    }

    // Use central missing-slots checker
    const missingSlots = getMissingSlots(convCtx.current);

    if (__DEV__) {
      console.log('[BookingDraft] After parsing:', {
        input: text,
        draft: { ...convCtx.current },
        missingSlots,
        nextAction: missingSlots.length === 0 ? 'search_providers' : `ask_${missingSlots[0]}`,
      });
    }

    const { category, location, time } = convCtx.current;

    // ── Step 2: No category detected (special handling for unrecognized input) ──
    if (!category) {
      const isDetailedMsg = text.length > 15;
      const isGenericRequest = /\b(help|find|book|need|want|looking|chahiye|chahye|karo|karwao|service|bulao|bhejo|problem|masla|kharab|issue)\b/i.test(text);

      if (isDetailedMsg && !isGenericRequest) {
        addAiMsg({
          text: 'Apki problem samajh aa gayi 🤔 Lekin is waqt hamare paas is type ki service available nahi hai.\n\nYeh services hain jo hum offer karte hain:',
          suggestedActions: dynamicCategories,
        });
      } else if (isGenericRequest) {
        addAiMsg({
          text: 'Zaroor! 💪 Batayein kaunsi service chahiye aapko?',
          suggestedActions: dynamicCategories,
        });
      } else {
        addAiMsg({
          text: 'Main aapko best service providers dhoondne mein help karunga! Neeche se service select karein ya apni problem batayein:',
          suggestedActions: dynamicCategories,
        });
      }
      return;
    }

    // ── Steps 3-5: Use central slot checker to ask for missing or search ──
    // Guard: if all slots filled → search immediately, never ask
    askForMissingSlots(convCtx.current);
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
        console.warn('[Voice] No recording URI');
        setVoiceStatus('idle'); setRecordingSecs(0);
        return;
      }

      console.log('[Voice] Transcribing audio:', uri);
      const result = await transcribeAudio(uri);

      setVoiceStatus('idle'); setRecordingSecs(0);

      if (result.error || !result.transcript) {
        console.warn('[Voice] Transcription error:', result.error);
        // Show error as assistant message
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          text: `Voice transcription failed: ${result.error || 'No speech detected'}. Please try again or type your request.`,
          timestamp: new Date(),
        }]);
        return;
      }

      console.log(`[Voice] ✅ Transcript: "${result.transcript}"`);
      // Auto-send the transcribed text as a user message
      handleSend(result.transcript);
    } catch (e: any) {
      console.warn('[Voice] Stop/transcribe error:', e.message);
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
                    onConfirm={() => handleSend('Haan confirm')}
                    onCancel={() => handleSend('Cancel')}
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
                    {item.providers.map((p, i) => (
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
                        onBook={() => router.push({
                          pathname: '/provider-detail',
                          params: { provider: JSON.stringify(p) },
                        })}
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
        query: name,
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
          subtitle="Find & book trusted providers"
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

          // Format location without duplicating city (e.g. NOT "Sargodha, Sargodha")
          const locationName = formatLocation(area, city);

          // ── MERGE into existing draft — do NOT clear service/time ──
          const prevDraft = { ...convCtx.current };
          convCtx.current.location = locationName;
          convCtx.current.area = area || null;
          convCtx.current.city = city || null;
          convCtx.current.latitude = latitude ?? null;
          convCtx.current.longitude = longitude ?? null;

          if (__DEV__) {
            const postMergeSlots = getMissingSlots(convCtx.current);
            console.log('[LocationMerge] Merged location into draft:', {
              previousDraft: prevDraft,
              newLocation: { area, city, latitude, longitude, locationName },
              mergedDraft: { ...convCtx.current },
              preservedFields: {
                category: convCtx.current.category,
                time: convCtx.current.time,
                originalUserPrompt: convCtx.current.originalUserPrompt,
                language: convCtx.current.language,
              },
              missingSlots: postMergeSlots,
              nextAction: postMergeSlots.length === 0 ? 'search_providers' : `ask_${postMergeSlots[0]}`,
            });
          }

          // Show location selection as a user message (this IS a real user action)
          setMessages((p) => [...p, {
            id: Date.now().toString(), role: 'user' as const,
            text: `📍 ${locationName}`, timestamp: new Date(),
          }]);

          // ── Use central slot checker (single source of truth) ──
          // Show location confirmation as assistant message
          addAiMsg({
            text: `📍 Location confirmed: **${locationName}**`,
          });

          // Ask for any remaining missing slots, or search if all filled
          askForMissingSlots(convCtx.current);
        }}
      />
    </View>
  );
}
