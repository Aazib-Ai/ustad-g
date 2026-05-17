/**
 * AIChatScreen — Intelligent AI chat interface for Ustad G.
 *
 * Now features:
 *   - Real conversational AI powered by Groq LLM
 *   - Context-aware responses using conversation history
 *   - Smart clarification with suggested quick actions
 *   - Full agentic pipeline for service requests
 *
 * AGENTS.md demo flow:
 *   User: "Mujhe kal subah G-13 mein AC technician chahiye"
 *   AI extracts → AC Technician | G-13 | Tomorrow Morning | Roman Urdu
 *   AI matches → CoolTech AC Services
 */

import React, { useRef, useState, useCallback } from 'react';
import {
  FlatList, KeyboardAvoidingView, Platform,
  Pressable, StyleSheet, Text, TextInput, View,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader } from '../components/ui';
import { orchestrateRequest } from '../services/agent';
import type { ConversationMessage } from '../services/agent';
import { colors, radii, shadows, spacing, typography, TOUCH_TARGET } from '../theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
  suggestedActions?: string[];
  action?: {
    type: 'view_providers';
    providers: string; // JSON string
    sessionId: string;
    intent: string; // JSON string
  };
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: '0',
    role: 'assistant',
    text: 'Assalamu alaikum! 👋\n\nMain Ustad G hun — aapka AI-powered service booking assistant. Mujhe batayein kya chahiye — Urdu, Roman Urdu, ya English mein.\n\nExample:\n"Mujhe kal subah G-13 mein AC technician chahiye"',
    timestamp: new Date(),
    suggestedActions: ['AC Technician chahiye', 'Plumber chahiye', 'What services do you have?'],
  },
];

export default function AIChatScreen() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  /**
   * Build conversation history from messages for LLM context.
   * We send the last 10 messages so the AI remembers the conversation.
   */
  const getConversationHistory = useCallback((): ConversationMessage[] => {
    return messages
      .filter((m) => m.id !== '0') // Skip the initial system greeting
      .slice(-10) // Last 10 messages
      .map((m) => ({
        role: m.role,
        content: m.text,
      }));
  }, [messages]);

  const handleSend = async (overrideText?: string) => {
    const messageText = overrideText || input.trim();
    if (!messageText || isSending) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: messageText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setIsSending(true);

    try {
      // Send with conversation history for context-aware responses
      const history = getConversationHistory();
      console.log('[AIChatScreen] 📡 Calling API with:', messageText);
      const result = await orchestrateRequest(messageText, undefined, history);
      console.log('[AIChatScreen] ✅ API Response:', JSON.stringify(result, null, 2));

      let aiMsg: ChatMessage;

      if (result.status === 'completed' && result.providers?.length) {
        // Full pipeline completed — show provider results
        const topProvider = result.providers[0];
        const intent = result.intent;
        aiMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: `✅ Mil gaye! **${result.providers.length} providers** aapke liye:\n\n` +
            `🔍 **${intent?.serviceType || 'Service'}** near **${intent?.area || 'your area'}**` +
            (intent?.requestedDate ? ` for **${intent.requestedDate}**` : '') + `\n\n` +
            `⭐ Top match: **${topProvider.business_name}** (Trust: ${topProvider.trust_score}/100, ${topProvider.distance_text || topProvider.distance_km.toFixed(1) + 'km'}, ★${topProvider.rating})\n\n` +
            `⏱️ ${((result.total_duration_ms || 0) / 1000).toFixed(1)}s mein complete hua\n\n` +
            `Neeche tap karein matched providers dekhne ke liye 👇`,
          timestamp: new Date(),
          action: {
            type: 'view_providers',
            providers: JSON.stringify(result.providers),
            sessionId: result.sessionId || '',
            intent: JSON.stringify(result.intent || {}),
          },
        };
      } else if (result.status === 'conversation') {
        // Conversational response from LLM
        aiMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: result.message || 'Main aapki madad kaise kar sakta hun?',
          timestamp: new Date(),
          suggestedActions: result.suggestedActions,
        };
      } else if (result.status === 'clarification_needed') {
        // Smart clarification
        aiMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: result.clarificationQuestion || result.message || 'Thori aur detail chahiye 🤔',
          timestamp: new Date(),
          suggestedActions: result.suggestedActions,
        };
      } else {
        // Failed or no providers
        aiMsg = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: result.error || 'Koi provider nahi mila. Doosra area ya service try karein!',
          timestamp: new Date(),
          suggestedActions: result.suggestedActions || ['Try a different service', 'Try a different area'],
        };
      }

      setMessages((prev) => [...prev, aiMsg]);
    } catch (e) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: '⚠️ Kuch galat ho gaya. Dobara try karein.',
        timestamp: new Date(),
        suggestedActions: ['Try again'],
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';

    return (
      <View style={[styles.messageRow, isUser && styles.messageRowUser]}>
        <View style={[
          styles.bubble,
          isUser ? styles.userBubble : styles.aiBubble,
          shadows.sm,
        ]}>
          <Text style={[
            styles.messageText,
            isUser ? styles.userText : styles.aiText,
          ]}>
            {item.text}
          </Text>

          {/* View Providers button */}
          {item.action?.type === 'view_providers' && (
            <Pressable
              style={styles.actionBtn}
              onPress={() => {
                router.push({
                  pathname: '/provider-matching',
                  params: {
                    providers: item.action!.providers,
                    sessionId: item.action!.sessionId,
                    intent: item.action!.intent,
                  },
                });
              }}
            >
              <Text style={styles.actionBtnText}>View Matched Providers →</Text>
            </Pressable>
          )}

          {/* Suggested quick actions */}
          {!isUser && item.suggestedActions && item.suggestedActions.length > 0 && (
            <View style={styles.suggestionsContainer}>
              {item.suggestedActions.map((action, index) => (
                <Pressable
                  key={index}
                  style={styles.suggestionChip}
                  onPress={() => handleSend(action)}
                >
                  <Text style={styles.suggestionText}>{action}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <AppScreen padded={false}>
      <View style={styles.headerPad}>
        <AppHeader
          title="AI Chat"
          rightIcon="🎙️"
          onRightPress={() => router.push('/voice-agent')}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        {/* Typing indicator */}
        {isSending && (
          <View style={styles.typingIndicator}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={styles.typingText}>Ustad G soch raha hai...</Text>
          </View>
        )}

        {/* Input Bar */}
        <View style={[styles.inputBar, shadows.md]}>
          <TextInput
            style={styles.input}
            placeholder={isSending ? 'AI soch raha hai...' : 'Apna request likhein...'}
            placeholderTextColor={colors.placeholder}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
            editable={!isSending}
            onSubmitEditing={() => handleSend()}
          />
          <Pressable
            style={[styles.sendBtn, (!input.trim() || isSending) && styles.sendBtnDisabled]}
            onPress={() => handleSend()}
            disabled={!input.trim() || isSending}
          >
            <Text style={styles.sendIcon}>{isSending ? '⏳' : '↑'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerPad: { paddingHorizontal: spacing.lg },
  messageList: {
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    justifyContent: 'flex-start',
  },
  messageRowUser: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '80%',
    padding: spacing.md,
    borderRadius: radii.xl,
  },
  aiBubble: {
    backgroundColor: colors.surfaceElevated,
    borderBottomLeftRadius: radii.xs,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: radii.xs,
  },
  messageText: {
    fontSize: typography.sizes.md,
    lineHeight: 22,
  },
  aiText: { color: colors.textPrimary },
  userText: { color: colors.textOnPrimary },
  actionBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.accent,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    alignItems: 'center',
  },
  actionBtnText: {
    color: colors.textOnAccent,
    fontWeight: typography.weights.bold,
    fontSize: typography.sizes.sm,
  },
  suggestionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  suggestionChip: {
    backgroundColor: colors.background,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  suggestionText: {
    fontSize: typography.sizes.xs,
    color: colors.textPrimary,
    fontWeight: typography.weights.medium,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  typingText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
    maxHeight: 100,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.inputBg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: TOUCH_TARGET,
    height: TOUCH_TARGET,
    borderRadius: TOUCH_TARGET / 2,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendIcon: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textOnAccent,
  },
});
