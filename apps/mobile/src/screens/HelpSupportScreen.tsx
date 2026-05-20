/**
 * HelpSupportScreen — Profile sub-screen
 * Fully dynamic support center featuring:
 * 1. Live Interactive Ustad G AI Support Chatbot (using the project's real Groq LLM)
 * 2. Proper Keyboard Avoiding layout so the input field is never hidden on Android or iOS
 * 3. Real Contact Options (Email support: aryanmirza1122@gmail.com, Call & WhatsApp: 03180769805)
 * 4. FAQ Accordions (removed Terms/Privacy).
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import { orchestrateRequest } from '../services/agent';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
} from '../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface FAQItem {
  question: string;
  answer: string;
}

const FAQS: FAQItem[] = [
  {
    question: 'How do I book a service?',
    answer: 'Go to the Home tab, tap the AI assistant or browse service categories. Select a service, choose your location on the Google Map, and confirm your booking.',
  },
  {
    question: 'How do I cancel a booking?',
    answer: 'Go to the Bookings tab, find the booking you want to cancel, and tap the cancel button. Cancellations made more than 2 hours before the scheduled time are free.',
  },
  {
    question: 'How do I become a service provider?',
    answer: 'Go to your Profile, tap "Switch to Provider Mode", fill in your service details, and start receiving bookings from customers in your area.',
  },
  {
    question: 'How do I edit or delete saved locations?',
    answer: 'Go to Profile → Saved Locations where you can add new addresses via Google Maps, delete old ones, or change your active/default location.',
  },
  {
    question: 'How do I change my account password?',
    answer: 'Go to Profile → Privacy & Security, tap "Change Password", and a password reset link will be sent directly to your registered Gmail address.',
  },
];

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: Date;
}

// Strict platform keywords to keep the bot focused on Ustad G
const PLATFORM_KEYWORDS = [
  'ustad', 'service', 'book', 'plumber', 'electrician', 'cleaning', 'ac', 'technician',
  'cancel', 'refund', 'money', 'pay', 'charge', 'price', 'map', 'location', 'gps', 'coordinates',
  'provider', 'partner', 'earn', 'job', 'dashboard', 'profile', 'saved location', 'work', 'home',
  'password', 'email', 'login', 'register', 'account', 'delete', 'privacy', 'security', 'terms',
  'contact', 'support', 'help', 'whatsapp', 'phone', 'call', 'mail', 'language', 'english',
  'hi', 'hello', 'hey', 'salam', 'assalam', 'kaise ho', 'kya hal', 'app', 'maker', 'built', 'developer'
];

export default function HelpSupportScreen() {
  const [activeTab, setActiveTab] = useState<'faq' | 'chat'>('faq');
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'bot',
      text: 'Hi! I am your Ustad G support assistant. Ask me anything about our platform, services, bookings, locations, or provider modes!',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  // Track keyboard visibility + height for manual offset
  const [kbVisible, setKbVisible] = useState(false);
  const [kbHeight, setKbHeight] = useState(0);
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKbVisible(true);
        setKbHeight(e.endCoordinates.height);
        if (activeTab === 'chat') {
          setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
        }
      },
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKbVisible(false);
        setKbHeight(0);
      },
    );
    return () => { showSub.remove(); hideSub.remove(); };
  }, [activeTab]);

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const userText = inputText.trim();
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // ── Scope Guard Check ──
    const query = userText.toLowerCase();
    const isPlatformRelated = PLATFORM_KEYWORDS.some(kw => query.includes(kw));

    if (!isPlatformRelated) {
      setTimeout(() => {
        setMessages(prev => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'bot',
            text: "I can only help you with questions about the Ustad G platform. I can't help you with other things. Please ask about Ustad G services, bookings, locations, or account settings!",
            timestamp: new Date()
          }
        ]);
        setIsTyping(false);
      }, 600);
      return;
    }

    try {
      // Build conversation history format expected by orchestrateRequest
      const conversationHistory = messages
        .filter(m => m.id !== '1') // skip first greeting
        .slice(-6)
        .map(m => ({
          role: m.sender === 'user' ? 'user' : 'assistant' as 'user' | 'assistant',
          content: m.text
        }));

      // Call the live Groq LLM Edge Function!
      const result = await orchestrateRequest(userText, undefined, conversationHistory);

      let botReply = '';
      if (result.status === 'conversation' && result.message) {
        botReply = result.message;
      } else if (result.status === 'clarification_needed' && result.clarificationQuestion) {
        botReply = result.clarificationQuestion;
      } else if (result.error) {
        botReply = result.error;
      } else {
        botReply = "I am here to guide you with any Ustad G queries. Let me know if you want to know about our services, how to switch to provider mode, or manage your saved locations!";
      }

      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'bot',
          text: botReply,
          timestamp: new Date()
        }
      ]);
    } catch (err) {
      console.warn('Chatbot LLM Error:', err);
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'bot',
          text: "I'm having trouble connecting to the live AI support server right now. However, you can book any service from the home tab or contact our support lines!",
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Help & Support"
          subtitle="We are active 24/7"
          showBack={true}
          showBell={false}
          rightElement={
            <View style={s.helpIcon}>
              <Feather name="life-buoy" size={20} color={colors.accent} />
            </View>
          }
        />
      </SafeAreaView>

      {/* ── TAB SELECTOR ── */}
      <View style={s.tabBar}>
        <Pressable
          style={[s.tabBtn, activeTab === 'faq' && s.tabBtnActive]}
          onPress={() => setActiveTab('faq')}
        >
          <Feather name="info" size={16} color={activeTab === 'faq' ? colors.primary : colors.textSecondary} />
          <Text style={[s.tabText, activeTab === 'faq' && s.tabTextActive]}>Contact & FAQs</Text>
        </Pressable>
        <Pressable
          style={[s.tabBtn, activeTab === 'chat' && s.tabBtnActive]}
          onPress={() => setActiveTab('chat')}
        >
          <Feather name="message-square" size={16} color={activeTab === 'chat' ? colors.primary : colors.textSecondary} />
          <Text style={[s.tabText, activeTab === 'chat' && s.tabTextActive]}>AI Support Bot</Text>
        </Pressable>
      </View>

      {activeTab === 'faq' ? (
        /* ══ TAB 1: FAQ AND CONTACTS ═══════════════════════════════════ */
        <ScrollView
          contentContainerStyle={s.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Contact Methods */}
          <Text style={s.sectionTitle}>Get in Touch</Text>
          <View style={s.contactGrid}>
            {/* Email Support */}
            <Pressable
              style={[s.contactCard, shadows.sm]}
              onPress={() => Linking.openURL('mailto:aryanmirza1122@gmail.com?subject=Ustad%20G%20Support%20Request')}
            >
              <View style={[s.contactIconWrap, { backgroundColor: '#FFF9E6' }]}>
                <Feather name="mail" size={20} color={colors.accent} />
              </View>
              <Text style={s.contactLabel}>Email Us</Text>
              <Text style={s.contactSub} numberOfLines={1}>aryanmirza1122@gmail.com</Text>
            </Pressable>

            {/* Call Support */}
            <Pressable
              style={[s.contactCard, shadows.sm]}
              onPress={() => Linking.openURL('tel:03180769805')}
            >
              <View style={[s.contactIconWrap, { backgroundColor: '#FFF9E6' }]}>
                <Feather name="phone" size={20} color={colors.accent} />
              </View>
              <Text style={s.contactLabel}>Call Helpline</Text>
              <Text style={s.contactSub}>03180769805</Text>
            </Pressable>

            {/* WhatsApp Support */}
            <Pressable
              style={[s.contactCard, shadows.sm]}
              onPress={() => Linking.openURL('https://wa.me/923180769805?text=Hi,%20I%20need%20help%20with%20Ustad%20G%20app')}
            >
              <View style={[s.contactIconWrap, { backgroundColor: '#FFF9E6' }]}>
                <Feather name="message-circle" size={20} color={colors.accent} />
              </View>
              <Text style={s.contactLabel}>WhatsApp</Text>
              <Text style={s.contactSub}>03180769805</Text>
            </Pressable>
          </View>

          {/* FAQs Accordion */}
          <Text style={s.sectionTitle}>Frequently Asked Questions</Text>
          <View style={[s.faqCard, shadows.sm]}>
            {FAQS.map((faq, idx) => {
              const isExpanded = expandedFAQ === idx;
              return (
                <Pressable
                  key={idx}
                  style={[
                    s.faqItem,
                    idx < FAQS.length - 1 && s.faqDivider,
                  ]}
                  onPress={() => setExpandedFAQ(isExpanded ? null : idx)}
                >
                  <View style={s.faqHeader}>
                    <Text style={s.faqQuestion}>{faq.question}</Text>
                    <View style={[s.faqChevron, isExpanded && s.faqChevronActive]}>
                      <Feather
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={isExpanded ? colors.accent : colors.textTertiary}
                      />
                    </View>
                  </View>
                  {isExpanded && (
                    <Text style={s.faqAnswer}>{faq.answer}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* About metadata */}
          <Text style={s.sectionTitle}>Platform Info</Text>
          <View style={[s.infoCard, shadows.sm]}>
            <View style={s.infoRow}>
              <Text style={s.infoLabel}>App Version</Text>
              <Text style={s.infoValue}>1.0.0 </Text>
            </View>
            <View style={[s.infoRow, s.infoDivider]}>
              <Text style={s.infoLabel}>Active Region</Text>
              <Text style={s.infoValue}>Pakistan</Text>
            </View>
          </View>

          <Text style={s.madeWith}>Made with ❤️ in Pakistan</Text>
        </ScrollView>
      ) : (
        /* ══ TAB 2: LIVE CHATBOT SCOPED TO USTAD G ══════════════════════ */
        <View style={s.chatContainer}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={s.chatScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {messages.map((msg) => {
              const isBot = msg.sender === 'bot';
              return (
                <View
                  key={msg.id}
                  style={[s.msgWrapper, isBot ? s.msgLeft : s.msgRight]}
                >
                  {isBot && (
                    <View style={s.botAvatar}>
                      <Feather name="pocket" size={14} color="#FFF" />
                    </View>
                  )}
                  <View style={[s.msgBubble, isBot ? s.bubbleBot : s.bubbleUser, shadows.sm]}>
                    <Text style={[s.msgText, isBot ? s.textBot : s.textUser]}>
                      {msg.text}
                    </Text>
                  </View>
                </View>
              );
            })}
            {isTyping && (
              <View style={[s.msgWrapper, s.msgLeft]}>
                <View style={s.botAvatar}>
                  <Feather name="pocket" size={14} color="#FFF" />
                </View>
                <View style={[s.msgBubble, s.bubbleBot, shadows.sm, { flexDirection: 'row', gap: 6, alignItems: 'center' }]}>
                  <ActivityIndicator size="small" color={colors.accent} />
                  <Text style={[s.msgText, s.textBot, { fontStyle: 'italic' }]}>thinking...</Text>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Chat Input Field — manual keyboard offset */}
          <View style={[s.inputBar, shadows.lg, { marginBottom: kbVisible ? kbHeight + 20 : 0 }]}>
            <TextInput
              style={s.chatInput}
              placeholder="Ask me about Ustad G..."
              placeholderTextColor={colors.textTertiary}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={handleSendMessage}
            />
            <Pressable
              style={[s.sendBtn, !inputText.trim() && s.sendBtnDisabled]}
              onPress={handleSendMessage}
              disabled={!inputText.trim()}
            >
              <Feather name="send" size={18} color={inputText.trim() ? colors.primary : colors.textTertiary} />
            </Pressable>
          </View>
        </View>
      )}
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
  helpIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  /* Tabs styling */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  tabBtnActive: {
    backgroundColor: colors.accentLight,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },

  scroll: { padding: spacing.md, paddingBottom: 40 },

  sectionTitle: {
    fontSize: 12, fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
    marginTop: 10,
  },

  /* Contact list */
  contactGrid: {
    flexDirection: 'column',
    gap: 10,
    marginBottom: spacing.lg,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
  },
  contactIconWrap: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
  },
  contactLabel: {
    fontSize: 14, fontWeight: '700',
    color: colors.textPrimary,
  },
  contactSub: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13, fontWeight: '600',
    color: colors.accentDeep,
  },

  /* FAQs */
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  faqItem: {
    padding: 16,
  },
  faqDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14, fontWeight: '600',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  faqChevron: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
    flexShrink: 0,
  },
  faqChevronActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accentSoft,
  },
  faqAnswer: {
    fontSize: 13, fontWeight: '500',
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: 12,
    paddingRight: 40,
  },

  /* Info Card */
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  infoDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  infoLabel: {
    fontSize: 14, fontWeight: '600',
    color: colors.textPrimary,
  },
  infoValue: {
    fontSize: 14, fontWeight: '500',
    color: colors.textSecondary,
  },

  madeWith: {
    textAlign: 'center',
    fontSize: 13, fontWeight: '600',
    color: colors.textTertiary,
    marginTop: spacing.sm,
  },

  /* Chat Container */
  chatContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  chatScroll: {
    padding: spacing.md,
    paddingBottom: 20,
  },
  msgWrapper: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
    maxWidth: '85%',
  },
  msgLeft: {
    alignSelf: 'flex-start',
    gap: 8,
  },
  msgRight: {
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
  },
  botAvatar: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  msgBubble: {
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  bubbleBot: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleUser: {
    backgroundColor: colors.accent,
    borderTopRightRadius: 4,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 20,
  },
  textBot: {
    color: colors.textPrimary,
    fontWeight: '500',
  },
  textUser: {
    color: colors.primary,
    fontWeight: '700',
  },

  /* Natural Input Bar in Flex (Pushed up cleanly by KeyboardAvoidingView) */
  inputBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderTopWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 10,
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: colors.border,
  },
});
