/**
 * TimelineItem — Agent trace timeline step.
 * Matches reference AI Chat: step indicator, title, detail, checkmark.
 * Used on Agent Trace screen to show the 6-step workflow.
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography } from '../../theme';

type TimelineStatus = 'completed' | 'active' | 'pending';

interface TimelineItemProps {
  step: number;
  title: string;
  detail?: string;
  status: TimelineStatus;
  isLast?: boolean;
  style?: ViewStyle;
}

export default function TimelineItem({
  step, title, detail, status, isLast, style,
}: TimelineItemProps) {
  const dotBg = status === 'completed' ? colors.success
    : status === 'active' ? colors.accent
    : colors.border;
  const dotIcon = status === 'completed' ? '✓' : `${step}`;

  return (
    <View style={[styles.container, style]}>
      {/* Left track */}
      <View style={styles.track}>
        <View style={[styles.dot, { backgroundColor: dotBg }]}>
          <Text style={[
            styles.dotText,
            status === 'completed' && styles.dotTextCompleted,
          ]}>{dotIcon}</Text>
        </View>
        {!isLast && (
          <View style={[
            styles.line,
            { backgroundColor: status === 'completed' ? colors.success : colors.borderLight },
          ]} />
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={[
          styles.title,
          status === 'pending' && styles.titlePending,
        ]}>{title}</Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', minHeight: 56 },
  track: { alignItems: 'center', marginRight: spacing.md, width: 28 },
  dot: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  dotText: {
    fontSize: typography.sizes.xs, fontWeight: typography.weights.bold,
    color: colors.textOnAccent,
  },
  dotTextCompleted: { color: '#FFFFFF', fontSize: 14 },
  line: { width: 2, flex: 1, marginVertical: spacing.xxs },
  content: { flex: 1, paddingBottom: spacing.md },
  title: {
    fontSize: typography.sizes.sm, fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  titlePending: { color: colors.textTertiary },
  detail: {
    fontSize: typography.sizes.xs, color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
});
