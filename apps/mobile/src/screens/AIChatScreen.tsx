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

import React, { useRef, useState, useCallback, useEffect } from 'react';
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
import type { ConversationMessage, RankedProviderResult } from '../services/agent';
import { colors, shadows } from '../theme';
import { useAuthStore } from '../store/authStore';
import LogoImage from '../components/ui/LogoImage';
import LockedHeader from '../components/ui/LockedHeader';
import AgentTraceLog from '../components/features/AgentTraceLog';
import type { TraceStep } from '../components/features/AgentTraceLog';
import ChatProviderCard from '../components/features/ChatProviderCard';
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
}

type FeatherIcon = React.ComponentProps<typeof Feather>['name'];

const ALL_CATEGORIES = [
  'AC Technician', 'Plumber', 'Electrician', 'Cleaner',
  'Mechanic', 'Carpenter', 'Painter', 'Tutor',
];

const CATEGORY_EMOJI: Record<string, string> = {
  'AC Technician': '❄️', 'Plumber': '🔧', 'Electrician': '⚡',
  'Cleaner': '🧹', 'Mechanic': '🔩', 'Carpenter': '🪵',
  'Painter': '🎨', 'Tutor': '📚',
};

const QUICK_CHIPS: { label: string; icon: FeatherIcon; query: string }[] = [
  { label: 'AC Repair',    icon: 'wind',     query: 'AC Technician' },
  { label: 'Plumber',      icon: 'droplet',  query: 'Plumber' },
  { label: 'Electrician',  icon: 'zap',      query: 'Electrician' },
  { label: 'Cleaner',      icon: 'trash-2',  query: 'Cleaner' },
  { label: 'Mechanic',     icon: 'settings', query: 'Mechanic' },
];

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
  location: string | null;
  time: string | null;
}

const INITIAL_MESSAGES: ChatMessage[] = [{
  id: '0',
  role: 'assistant',
  text: 'Assalam-u-Alaikum! 👋\n\nMain aapka AI Service Assistant hoon. Batayein aapko kya service chahiye — main best trusted providers dhoond kar dikhaon ga!',
  timestamp: new Date(),
  suggestedActions: ALL_CATEGORIES,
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

  // ── Conversation context (remembers collected fields) ──
  const convCtx = useRef<ConversationContext>({ category: null, location: null, time: null });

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

  // ── Send — smart conversational flow (Roman Urdu + English) ──
  const handleSend = async (overrideText?: string) => {
    const text = (overrideText || input).trim();
    if (!text || isSending) return;

    // Intercept map picker action
    if (text === '📍 Select from Map') {
      setShowMapPicker(true);
      return;
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(), role: 'user', text, timestamp: new Date(),
    };
    setMessages((p) => [...p, userMsg]);
    if (!overrideText) setInput('');

    // ── Step 0: Greeting → show all 8 categories ──
    const isGreeting = GREETING_PATTERNS.some((pat) => pat.test(text.trim()));
    if (isGreeting) {
      addAiMsg({
        text: 'Walaikum Assalam! 👋\n\nBatayein aapko kya kaam karwana hai? Neeche se select karein ya apni problem detail mein likhein:',
        suggestedActions: ALL_CATEGORIES,
      });
      return;
    }

    // ── Step 0b: Out-of-context check ──
    if (isOutOfContext(text)) {
      addAiMsg({
        text: 'Main aapka service booking assistant hoon 😊 Main AC repair, plumber, electrician, cleaner aur bohot si services mein help kar sakta hoon.\n\nBatayein kya service chahiye?',
        suggestedActions: ALL_CATEGORIES,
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

    const { category, location, time } = convCtx.current;

    // ── Step 2: No category detected ──
    if (!category) {
      const isDetailedMsg = text.length > 15;
      const isGenericRequest = /\b(help|find|book|need|want|looking|chahiye|chahye|karo|karwao|service|bulao|bhejo|problem|masla|kharab|issue)\b/i.test(text);

      if (isDetailedMsg && !isGenericRequest) {
        // User described a real problem but it doesn't match any known category
        addAiMsg({
          text: 'Apki problem samajh aa gayi 🤔 Lekin is waqt hamare paas is type ki service available nahi hai.\n\nYeh services hain jo hum offer karte hain:',
          suggestedActions: ALL_CATEGORIES,
        });
      } else if (isGenericRequest) {
        addAiMsg({
          text: 'Zaroor! 💪 Batayein kaunsi service chahiye aapko?',
          suggestedActions: ALL_CATEGORIES,
        });
      } else {
        addAiMsg({
          text: 'Main aapko best service providers dhoondne mein help karunga! Neeche se service select karein ya apni problem batayein:',
          suggestedActions: ALL_CATEGORIES,
        });
      }
      return;
    }

    // ── Step 3: Have category but no location → ask for it ──
    if (!location) {
      addAiMsg({
        text: `Bohat acha! **${category}** ke liye best providers dhoondta hoon 📍\n\nAap kis area mein hain? Map se select karein ya area ka naam likhein:`,
        suggestedActions: ['📍 Select from Map'],
      });
      return;
    }

    // ── Step 4: Have category + location but no time → ask for it ──
    if (!time) {
      addAiMsg({
        text: `**${category}** — **${location}** mein dhoond raha hoon 👍\n\nKab chahiye aapko service?`,
        suggestedActions: ['Abhi / ASAP', 'Aaj subah', 'Aaj shaam', 'Kal subah', 'Kal dopahar'],
      });
      return;
    }

    // ── Step 5: ALL collected → call backend orchestration ──
    setIsSending(true);
    setThinkingLabel('Aapki request samajh raha hoon...');

    const fullQuery = `Find ${category} in ${location} for ${time}`;

    try {
      const result = await orchestrateRequest(fullQuery, undefined, getHistory());
      let aiMsg: ChatMessage;
      let shouldResetCtx = false;

      if (result.status === 'completed' && result.providers?.length) {
        const traceSteps = buildTraceSteps(result);
        aiMsg = {
          id: (Date.now() + 1).toString(), role: 'assistant', timestamp: new Date(),
          text: `🎉 **${location}** mein **${result.providers.length}** trusted **${category}** mil gaye hain! Yeh hain best matches:`,
          traceSteps,
          providers: result.providers.slice(0, 3),
          action: {
            type: 'view_providers',
            providers: JSON.stringify(result.providers),
            sessionId: result.sessionId || '',
            intent: JSON.stringify(result.intent || {}),
          },
        };
        shouldResetCtx = true;
      } else if (result.status === 'completed' && !result.providers?.length) {
        const traceSteps = buildTraceSteps(result);
        aiMsg = {
          id: (Date.now() + 1).toString(), role: 'assistant', timestamp: new Date(),
          text: `Maaf kijiye 😔 **${location}** mein **${category}** abhi available nahi hain **${time}** ke liye.\n\nDoosra area ya time try karein?`,
          traceSteps,
          isEmpty: true,
          suggestedActions: ['Doosra area try karein', 'Doosra time', 'Doosri service'],
        };
        shouldResetCtx = true;
      } else {
        // Backend asked for clarification — keep context
        aiMsg = {
          id: (Date.now() + 1).toString(), role: 'assistant', timestamp: new Date(),
          text: result.clarificationQuestion || result.message || result.error || 'Thori aur detail de dein please?',
          suggestedActions: result.suggestedActions,
        };
      }
      setMessages((p) => [...p, aiMsg]);

      if (shouldResetCtx) {
        convCtx.current = { category: null, location: null, time: null };
      }
    } catch {
      setMessages((p) => [...p, {
        id: (Date.now() + 1).toString(), role: 'assistant', timestamp: new Date(),
        text: 'Kuch galat ho gaya 😔 Dobara try karein please.',
        suggestedActions: ['Dobara try karein'],
      }]);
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
      recordingRef.current = null;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      setVoiceStatus('idle'); setRecordingSecs(0);
    } catch { setVoiceStatus('idle'); }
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

                <Text style={styles.aiText}>{item.text}</Text>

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

        {/* ── Quick chips (always visible) ────────────────── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickChipsScroll}
          style={{ backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.divider }}
          keyboardShouldPersistTaps="handled"
        >
          {QUICK_CHIPS.map((c) => (
            <Pressable
              key={c.label}
              style={styles.quickChip}
              onPress={() => handleSend(c.query)}
              disabled={isSending}
            >
              <Feather name={c.icon} size={13} color={colors.accent} />
              <Text style={styles.quickChipText}>{c.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* ── Input bar ──────────────────────────────────── */}
        <View style={[
          styles.inputBarOuter,
          { paddingBottom: keyboardVisible ? 8 : TAB_BAR_CLEARANCE },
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
              disabled={isSending}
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
          // Set the location in conversation context
          const locationName = [area, city].filter(Boolean).join(', ');
          convCtx.current.location = locationName;

          // Add user message showing selected location
          const userMsg: ChatMessage = {
            id: Date.now().toString(),
            role: 'user',
            text: `📍 ${locationName}`,
            timestamp: new Date(),
          };
          setMessages((p) => [...p, userMsg]);

          // Continue the conversation flow
          const { category, location, time } = convCtx.current;
          if (category && location && !time) {
            addAiMsg({
              text: `**${category}** — **${location}** mein dhoond raha hoon 👍\n\nKab chahiye aapko service?`,
              suggestedActions: ['Abhi / ASAP', 'Aaj subah', 'Aaj shaam', 'Kal subah', 'Kal dopahar'],
            });
          } else if (category && location && time) {
            // All fields filled — trigger the search
            handleSend(`Find ${category} in ${location} for ${time}`);
          }
        }}
      />
    </View>
  );
}
