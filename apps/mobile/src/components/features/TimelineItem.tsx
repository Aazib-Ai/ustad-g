/**
 * TimelineItem — new_design.md §Screen 21
 *
 * Spec:
 *   - Yellow dots for completed steps
 *   - Active: pulsing yellow dot
 *   - Pending: grey outline dot
 *   - Feather check icon for completed
 */

import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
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
  const isCompleted = status === 'completed';
  const isActive = status === 'active';

  const dotBg = isCompleted
    ? colors.accent        // #FFC21A yellow
    : isActive
    ? colors.accentSoft    // soft yellow for active
    : colors.surface;

  const dotBorder = isCompleted
    ? colors.accent
    : isActive
    ? colors.accent
    : colors.border;

  const lineColor = isCompleted ? colors.accent : colors.divider;

  return (
    <View style={[styles.container, style]}>
      {/* Left track */}
      <View style={styles.track}>
        <View style={[
          styles.dot,
          { backgroundColor: dotBg, borderColor: dotBorder, borderWidth: isCompleted ? 0 : 1.5 },
        ]}>
          {isCompleted ? (
            <Feather name="check" size={13} color={colors.primary} />
          ) : (
            <Text style={[styles.dotNum, { color: isActive ? colors.accentDeep : colors.textTertiary }]}>
              {step}
            </Text>
          )}
        </View>
        {!isLast && <View style={[styles.line, { backgroundColor: lineColor }]} />}
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={[styles.title, !isCompleted && !isActive && styles.titlePending]}>
          {title}
        </Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', minHeight: 56 },
  track: { alignItems: 'center', marginRight: spacing.md, width: 28 },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotNum: {
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
  line: {
    width: 2,
    flex: 1,
    marginVertical: 3,
    borderRadius: 1,
  },
  content: { flex: 1, paddingBottom: spacing.md },
  title: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 3,
  },
  titlePending: { color: colors.textTertiary },
  detail: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 4,
    fontWeight: '500',
    lineHeight: 17,
  },
});
