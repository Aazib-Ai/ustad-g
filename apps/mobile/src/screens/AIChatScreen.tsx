/**
 * AIChatScreen — Natural language chat interface for service requests.
 *
 * AGENTS.md demo flow:
 *   User: "Mujhe kal subah G-13 mein AC technician chahiye"
 *   AI extracts → AC Technician | G-13 | Tomorrow Morning | Roman Urdu
 *   AI matches → CoolTech AC Services
 *
 * Design: Warm cream background, white message bubbles,
 * elevated input bar, send button.
 */

import React, { useRef, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Platform,
  Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader } from '../components/ui';
import { colors, radii, shadows, spacing, typography, TOUCH_TARGET } from '../theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: '0',
    role: 'assistant',
    text: 'Assalamu alaikum! 👋\n\nI\'m your Ustad G assistant. Tell me what service you need — in Urdu, Roman Urdu, or English.\n\nFor example:\n"Mujhe kal subah G-13 mein AC technician chahiye"',
    timestamp: new Date(),
  },
];

export default function AIChatScreen() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const handleSend = async () => {
    if (!input.trim() || isSending) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    // Simulate AI response (will be replaced with Edge Function call)
    setTimeout(() => {
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: '✅ Got it! Let me find the best providers for you.\n\n🔍 Searching for **AC Technicians** near **G-13, Islamabad** for **tomorrow morning**...\n\nI found **3 providers**. CoolTech AC Services is the top match with a **98 trust score**!',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsSending(false);
    }, 1500);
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

        {/* Input Bar */}
        <View style={[styles.inputBar, shadows.md]}>
          <TextInput
            style={styles.input}
            placeholder="Type your request..."
            placeholderTextColor={colors.placeholder}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
            editable={!isSending}
          />
          <Pressable
            style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!input.trim() || isSending}
          >
            <Text style={styles.sendIcon}>↑</Text>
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
