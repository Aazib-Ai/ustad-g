/**
 * TraceStepDetail — Expandable detail card for a single agent trace step.
 *
 * Shows input data, decision reasoning, output data, tool used, and timing
 * in a premium card that expands below its parent TimelineItem.
 *
 * Design: Warm cream card with subtle border, Feather icons, Ustad G theme.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../../theme';
import { formatTraceInput, formatTraceOutput, formatDuration, getTraceDuration } from '../../utils/traceFormatters';
import type { AgentTrace } from '../../../../../packages/shared/types';

type FeatherIcon = React.ComponentProps<typeof Feather>['name'];

interface TraceStepDetailProps {
  trace: AgentTrace;
}

// ─── Inline sub-components ──────────────────────────────────────────

function DataSection({
  icon,
  title,
  items,
  accentColor,
}: {
  icon: FeatherIcon;
  title: string;
  items: { label: string; value: string; icon?: string }[];
  accentColor?: string;
}) {
  if (!items || items.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIconWrap, accentColor ? { backgroundColor: accentColor + '18' } : undefined]}>
          <Feather name={icon} size={11} color={accentColor || colors.accent} />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {items.map((item, i) => (
        <View key={i} style={styles.dataRow}>
          {item.icon ? (
            <Feather name={item.icon as FeatherIcon} size={11} color={colors.textTertiary} style={styles.dataIcon} />
          ) : (
            <View style={styles.dataDot} />
          )}
          <Text style={styles.dataLabel}>{item.label}</Text>
          <Text style={styles.dataValue} numberOfLines={2}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

function ReasoningBlock({ text }: { text: string }) {
  if (!text) return null;
  return (
    <View style={styles.reasoningBlock}>
      <View style={styles.reasoningBar} />
      <View style={styles.reasoningContent}>
        <View style={styles.reasoningHeader}>
          <Feather name="cpu" size={10} color={colors.accent} />
          <Text style={styles.reasoningLabel}>Agent Reasoning</Text>
        </View>
        <Text style={styles.reasoningText}>{text}</Text>
      </View>
    </View>
  );
}

// ─── Main Component ─────────────────────────────────────────────────

export default function TraceStepDetail({ trace }: TraceStepDetailProps) {
  const inputItems = formatTraceInput(trace.node_name, trace.input || {});
  const outputItems = formatTraceOutput(trace.node_name, trace.output || {});
  const duration = getTraceDuration(trace);
  const toolName = trace.tool_used || '';
  const timestamp = trace.created_at
    ? new Date(trace.created_at).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      })
    : '';

  const statusColor = trace.status === 'success' ? '#22C55E' : trace.status === 'failure' ? colors.error : colors.textTertiary;

  return (
    <View style={styles.container}>
      {/* Input Section */}
      <DataSection
        icon="log-in"
        title="Input"
        items={inputItems}
        accentColor="#3B82F6"
      />

      {/* Decision Reasoning */}
      {trace.decision_reason ? <ReasoningBlock text={trace.decision_reason} /> : null}

      {/* Output Section */}
      <DataSection
        icon="log-out"
        title="Output"
        items={outputItems}
        accentColor="#22C55E"
      />

      {/* Footer: Tool, Status, Duration, Timestamp */}
      <View style={styles.footer}>
        {toolName ? (
          <View style={styles.footerChip}>
            <Feather name="cpu" size={9} color={colors.accent} />
            <Text style={styles.footerChipText}>{toolName}</Text>
          </View>
        ) : null}
        <View style={[styles.footerChip, { backgroundColor: statusColor + '14' }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.footerChipText, { color: statusColor }]}>
            {trace.status === 'success' ? 'Success' : trace.status === 'failure' ? 'Failed' : trace.status}
          </Text>
        </View>
        {duration > 0 ? (
          <View style={styles.footerChip}>
            <Feather name="clock" size={9} color={colors.textTertiary} />
            <Text style={styles.footerChipText}>{formatDuration(duration)}</Text>
          </View>
        ) : null}
        {timestamp ? (
          <Text style={styles.timestampText}>{timestamp}</Text>
        ) : null}
      </View>
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.ms,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    gap: spacing.sm,
  },

  // Section
  section: {
    gap: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  sectionIconWrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255,194,26,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Data row
  dataRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 26,
    paddingVertical: 2,
    gap: 6,
  },
  dataIcon: {
    marginTop: 2,
  },
  dataDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textTertiary,
    marginTop: 6,
  },
  dataLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    minWidth: 70,
  },
  dataValue: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textPrimary,
    flex: 1,
    lineHeight: 16,
  },

  // Reasoning
  reasoningBlock: {
    flexDirection: 'row',
    gap: 0,
  },
  reasoningBar: {
    width: 3,
    borderRadius: 1.5,
    backgroundColor: colors.accent,
    marginRight: spacing.sm,
  },
  reasoningContent: {
    flex: 1,
    paddingVertical: 2,
  },
  reasoningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  reasoningLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  reasoningText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: colors.textSecondary,
    lineHeight: 17,
    fontStyle: 'italic',
  },

  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  footerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  footerChipText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  timestampText: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.textTertiary,
    marginLeft: 'auto',
  },
});
