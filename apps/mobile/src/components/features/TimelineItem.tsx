/**
 * TimelineItem — new_design.md §Screen 21
 *
 * Spec:
 *   - Yellow dots for completed steps
 *   - Active: pulsing yellow dot
 *   - Pending: grey outline dot
 *   - Feather check icon for completed
 *   - NEW: Tap-to-expand with TraceStepDetail for agent trace view
 */

import React from 'react';
import { LayoutAnimation, Platform, Pressable, StyleSheet, Text, UIManager, View, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../../theme';
import TraceStepDetail from './TraceStepDetail';
import type { AgentTrace } from '../../../../../packages/shared/types';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type TimelineStatus = 'completed' | 'active' | 'pending';

interface TimelineItemProps {
  step: number;
  title: string;
  detail?: string;
  status: TimelineStatus;
  isLast?: boolean;
  style?: ViewStyle;
  /** Full trace data for expandable detail view */
  trace?: AgentTrace;
  /** Whether this step is currently expanded */
  expanded?: boolean;
  /** Toggle expand/collapse callback */
  onToggle?: () => void;
}

export default function TimelineItem({
  step, title, detail, status, isLast, style,
  trace, expanded, onToggle,
}: TimelineItemProps) {
  const isCompleted = status === 'completed';
  const isActive = status === 'active';
  const isExpandable = !!trace && !!onToggle;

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

  const handlePress = () => {
    if (!isExpandable) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onToggle!();
  };

  const ContentWrapper = isExpandable ? Pressable : View;
  const wrapperProps = isExpandable
    ? { onPress: handlePress, style: [styles.pressable, expanded && styles.pressableExpanded] }
    : { style: undefined as ViewStyle | undefined };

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
      <ContentWrapper {...wrapperProps}>
        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, !isCompleted && !isActive && styles.titlePending]} numberOfLines={expanded ? undefined : 1}>
              {title}
            </Text>
            {isExpandable && (
              <Feather
                name={expanded ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={colors.textTertiary}
                style={styles.chevron}
              />
            )}
          </View>
          {!expanded && detail && <Text style={styles.detail} numberOfLines={2}>{detail}</Text>}
          {expanded && trace && <TraceStepDetail trace={trace} />}
        </View>
      </ContentWrapper>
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
  pressable: {
    flex: 1,
  },
  pressableExpanded: {
    // subtle highlight when expanded
  },
  content: { flex: 1, paddingBottom: spacing.md },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  title: {
    fontSize: typography.sizes.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  titlePending: { color: colors.textTertiary },
  chevron: {
    marginLeft: spacing.xs,
  },
  detail: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 4,
    fontWeight: '500',
    lineHeight: 17,
  },
});
