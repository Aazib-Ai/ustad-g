/**
 * LiveTranscriptView — Scrolling live transcript for voice sessions
 *
 * Shows the last N lines of conversation between user and Gemini.
 * - Gemini lines: left-aligned, dark text
 * - User lines: right-aligned, pill style
 * - Partial (streaming) lines shown in lighter colour
 * - Auto-scrolls to the latest line
 */

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, spacing, typography } from '../../theme';
import type { TranscriptLine } from '../../services/geminiLive';

interface LiveTranscriptViewProps {
  lines: TranscriptLine[];
  maxLines?: number;
}

function TranscriptItem({ line, index }: { line: TranscriptLine; index: number }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, []);

  const isUser = line.role === 'user';

  return (
    <Animated.View
      style={[
        styles.lineRow,
        isUser ? styles.lineRowUser : styles.lineRowGemini,
        { opacity: fadeAnim },
      ]}
    >
      {!isUser && (
        <View style={styles.geminiDot} />
      )}
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleGemini]}>
        {!isUser && (
          <Text style={styles.roleLabel}>Ustad G</Text>
        )}
        <Text
          style={[
            styles.lineText,
            isUser ? styles.lineTextUser : styles.lineTextGemini,
            line.isPartial && styles.lineTextPartial,
          ]}
          numberOfLines={3}
        >
          {line.text}
        </Text>
      </View>
    </Animated.View>
  );
}

export default function LiveTranscriptView({
  lines,
  maxLines = 8,
}: LiveTranscriptViewProps) {
  const scrollRef = useRef<ScrollView>(null);
  const displayed = lines.slice(-maxLines);

  useEffect(() => {
    // Auto-scroll to bottom on new lines
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 50);
  }, [lines.length]);

  if (displayed.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Boliye... main sun raha hoon 🎙️</Text>
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {displayed.map((line, i) => (
        <TranscriptItem key={`${line.timestamp.getTime()}-${i}`} line={line} index={i} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.ms,
    gap: 8,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  lineRowGemini: {
    justifyContent: 'flex-start',
  },
  lineRowUser: {
    justifyContent: 'flex-end',
  },
  geminiDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
    marginBottom: 4,
    flexShrink: 0,
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 16,
    paddingHorizontal: spacing.ms,
    paddingVertical: spacing.xs + 2,
  },
  bubbleGemini: {
    backgroundColor: 'rgba(0,0,0,0.04)',
    borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  roleLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  lineText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  lineTextGemini: {
    color: colors.textPrimary,
  },
  lineTextUser: {
    color: '#FFFFFF',
  },
  lineTextPartial: {
    opacity: 0.6,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textTertiary,
    fontWeight: '500',
    textAlign: 'center',
  },
});
