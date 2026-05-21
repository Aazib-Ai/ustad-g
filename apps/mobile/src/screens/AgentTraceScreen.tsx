/**
 * AgentTraceScreen — Enhanced agent trace timeline with chat recap & expandable steps.
 *
 * Sections:
 *   A. Conversation Recap — Chat-style bubbles showing user request → agent understanding → result
 *   B. Expandable Workflow Timeline — Tap any step to see input/output/reasoning detail
 *   C. Tools & Performance — Tools used list with timing breakdown
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, LayoutAnimation, Platform, ScrollView, StyleSheet, Text, UIManager, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { AppScreen, AppHeader, SectionHeader, EmptyState } from '../components/ui';
import { TimelineItem } from '../components/features';
import { getAgentTraces, getBookingTraces } from '../services/agent';
import { colors, radii, shadows, spacing, typography } from '../theme';
import { buildConversationRecap, getTraceDuration, getTraceSummary, formatDuration } from '../utils/traceFormatters';
import type { AgentTrace } from '../../../../packages/shared/types';
import type { RecapMessage } from '../utils/traceFormatters';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ─── Constants ──────────────────────────────────────────────────────

const NODE_LABELS: Record<string, string> = {
  intentUnderstandingNode: 'Intent Parsed',
  locationResolutionNode: 'Location Resolved',
  providerDiscoveryNode: 'Providers Found',
  distanceCalculationNode: 'Distance Calculated',
  rankingNode: 'Ranked Options',
  bookingNode: 'Booking Created',
  followUpNode: 'Reminder Scheduled',
  clarificationNode: 'Clarification Needed',
  failureNode: 'Error Occurred',
};

const NODE_TOOLS: Record<string, string> = {
  intentUnderstandingNode: 'Groq (Llama 3.3)',
  locationResolutionNode: 'Google Geocoding',
  providerDiscoveryNode: 'Supabase Query',
  distanceCalculationNode: 'Google Distance Matrix',
  rankingNode: 'Deterministic Ranker',
  bookingNode: 'Supabase Mutation',
  followUpNode: 'Notification System',
};

const NODE_ICONS: Record<string, string> = {
  intentUnderstandingNode: 'message-circle',
  locationResolutionNode: 'map-pin',
  providerDiscoveryNode: 'search',
  distanceCalculationNode: 'navigation',
  rankingNode: 'bar-chart-2',
  bookingNode: 'check-square',
  followUpNode: 'bell',
  clarificationNode: 'help-circle',
  failureNode: 'alert-triangle',
};

type FeatherIcon = React.ComponentProps<typeof Feather>['name'];

// ─── Chat Recap Bubble ──────────────────────────────────────────────

function RecapBubble({ message }: { message: RecapMessage }) {
  const isUser = message.type === 'user';
  const isResult = message.type === 'result';
  const isError = message.type === 'error';

  const bubbleStyle = isUser
    ? styles.userBubble
    : isResult
    ? styles.resultBubble
    : isError
    ? styles.errorBubble
    : styles.agentBubble;

  const titleStyle = isUser
    ? styles.userBubbleTitle
    : isResult
    ? styles.resultBubbleTitle
    : isError
    ? styles.errorBubbleTitle
    : styles.agentBubbleTitle;

  const bodyStyle = isUser
    ? styles.userBubbleBody
    : isResult
    ? styles.resultBubbleBody
    : isError
    ? styles.errorBubbleBody
    : styles.agentBubbleBody;

  return (
    <View style={[styles.bubbleRow, isUser && styles.bubbleRowUser]}>
      {!isUser && (
        <View style={[styles.bubbleAvatar, isResult && styles.resultAvatar, isError && styles.errorAvatar]}>
          <Feather
            name={isResult ? 'check' : isError ? 'alert-triangle' : 'cpu'}
            size={12}
            color={isResult ? '#22C55E' : isError ? colors.error : colors.accent}
          />
        </View>
      )}
      <View style={[styles.bubble, bubbleStyle]}>
        <Text style={titleStyle}>{message.title}</Text>
        <Text style={bodyStyle}>{message.body}</Text>
        {message.details && message.details.length > 0 && (
          <View style={styles.bubbleDetails}>
            {message.details.map((d, i) => (
              <View key={i} style={styles.bubbleDetailRow}>
                {d.icon && (
                  <Feather name={d.icon as FeatherIcon} size={11} color={isUser ? 'rgba(255,255,255,0.7)' : colors.textTertiary} />
                )}
                <Text style={[styles.bubbleDetailLabel, isUser && styles.bubbleDetailLabelUser]}>{d.label}:</Text>
                <Text style={[styles.bubbleDetailValue, isUser && styles.bubbleDetailValueUser]}>{d.value}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
      {isUser && (
        <View style={styles.userAvatar}>
          <Feather name="user" size={12} color={colors.textOnPrimary} />
        </View>
      )}
    </View>
  );
}

// ─── Main Screen ────────────────────────────────────────────────────

export default function AgentTraceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sessionId?: string; bookingId?: string }>();
  const [traces, setTraces] = useState<AgentTrace[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  useEffect(() => { loadTraces(); }, [params.sessionId, params.bookingId]);

  const loadTraces = async () => {
    setLoading(true);
    let result;
    if (params.sessionId) {
      result = await getAgentTraces(params.sessionId);
    } else if (params.bookingId) {
      result = await getBookingTraces(params.bookingId);
    }
    if (result?.data) setTraces(result.data);
    setLoading(false);
  };

  // Compute derived data
  const totalDuration = useMemo(() =>
    traces.reduce((sum, t) => sum + getTraceDuration(t), 0),
    [traces]
  );

  const recapMessages = useMemo(() =>
    buildConversationRecap(traces),
    [traces]
  );

  const allSuccess = useMemo(() =>
    traces.every(t => t.status === 'success'),
    [traces]
  );

  const handleToggle = useCallback((index: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedIndex(prev => prev === index ? null : index);
  }, []);

  // ─── Loading ────────────────────────────────────────────────────

  if (loading) {
    return (
      <AppScreen>
        <AppHeader title="Agent Trace" onBack={() => router.back()} />
        <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxxl }} />
      </AppScreen>
    );
  }

  // ─── Empty ──────────────────────────────────────────────────────

  if (!traces.length) {
    return (
      <AppScreen>
        <AppHeader title="Agent Trace" onBack={() => router.back()} />
        <EmptyState iconName="cpu" title="No trace data" message="Agent trace will appear here after an AI workflow runs." />
      </AppScreen>
    );
  }

  // ─── Success ────────────────────────────────────────────────────

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Agent Trace" onBack={() => router.back()} />

        {/* ── Summary Card ────────────────────────────────────── */}
        <View style={[styles.summaryCard, shadows.md]}>
          <View style={styles.summaryTop}>
            <View style={[styles.summaryIcon, allSuccess && styles.summaryIconSuccess]}>
              <Feather
                name={allSuccess ? 'check-circle' : 'activity'}
                size={18}
                color={allSuccess ? '#22C55E' : colors.accent}
              />
            </View>
            <View style={styles.summaryTextWrap}>
              <Text style={styles.summaryTitle}>
                {allSuccess ? 'AI Workflow Complete' : 'AI Workflow Trace'}
              </Text>
              <Text style={styles.summarySubtitle}>
                {traces.length} steps executed{totalDuration ? ` in ${formatDuration(totalDuration)}` : ''}
              </Text>
            </View>
          </View>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaValue}>{traces.length}</Text>
              <Text style={styles.metaLabel}>Steps</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={styles.metaValue}>{totalDuration ? formatDuration(totalDuration) : '—'}</Text>
              <Text style={styles.metaLabel}>Duration</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={[styles.metaValue, { color: allSuccess ? '#22C55E' : colors.error }]}>
                {allSuccess ? '✓' : '!'}
              </Text>
              <Text style={styles.metaLabel}>{allSuccess ? 'Success' : 'Partial'}</Text>
            </View>
          </View>
        </View>

        {/* ── Conversation Recap ───────────────────────────────── */}
        {recapMessages.length > 0 && (
          <>
            <SectionHeader title="Conversation" />
            <View style={[styles.recapCard, shadows.sm]}>
              {recapMessages.map((msg) => (
                <RecapBubble key={msg.id} message={msg} />
              ))}
            </View>
          </>
        )}

        {/* ── Expandable Workflow Timeline ──────────────────────── */}
        <SectionHeader title="Workflow Timeline" />
        <View style={styles.timelineHint}>
          <Feather name="info" size={11} color={colors.textTertiary} />
          <Text style={styles.timelineHintText}>Tap any step to see details</Text>
        </View>
        <View style={[styles.timelineCard, shadows.sm]}>
          {traces.map((trace, i) => (
            <TimelineItem
              key={trace.id || i}
              step={i + 1}
              title={NODE_LABELS[trace.node_name] || trace.action || trace.node_name}
              detail={getTraceSummary(trace)}
              status={trace.status === 'success' ? 'completed' : trace.status === 'failure' ? 'active' : 'pending' as any}
              isLast={i === traces.length - 1}
              trace={trace}
              expanded={expandedIndex === i}
              onToggle={() => handleToggle(i)}
            />
          ))}
        </View>

        {/* ── Tools & Performance ───────────────────────────────── */}
        <SectionHeader title="Tools & Performance" />
        <View style={[styles.toolsCard, shadows.sm]}>
          {traces.map((trace, i) => {
            const toolName = trace.tool_used || NODE_TOOLS[trace.node_name] || 'System';
            const dur = getTraceDuration(trace);
            const icon = NODE_ICONS[trace.node_name] || 'cpu';
            return (
              <View key={trace.id || i} style={[styles.toolRow, i < traces.length - 1 && styles.toolRowBorder]}>
                <View style={styles.toolLeft}>
                  <View style={styles.toolIconWrap}>
                    <Feather name={icon as FeatherIcon} size={12} color={colors.accent} />
                  </View>
                  <View>
                    <Text style={styles.toolName}>{toolName}</Text>
                    <Text style={styles.toolUsage}>{NODE_LABELS[trace.node_name] || trace.action}</Text>
                  </View>
                </View>
                <View style={styles.toolRight}>
                  {dur > 0 && <Text style={styles.toolDuration}>{formatDuration(dur)}</Text>}
                  <View style={[styles.toolStatus, { backgroundColor: trace.status === 'success' ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)' }]}>
                    <View style={[styles.toolStatusDot, { backgroundColor: trace.status === 'success' ? '#22C55E' : colors.error }]} />
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },

  // Summary Card
  summaryCard: {
    backgroundColor: colors.accentLight,
    borderRadius: radii.xl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,194,26,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryIconSuccess: {
    backgroundColor: 'rgba(34,197,94,0.15)',
  },
  summaryTextWrap: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  summarySubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  metaItem: { alignItems: 'center' },
  metaValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
  },
  metaLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
  metaDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.border,
  },

  // Conversation Recap
  recapCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  bubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bubbleRowUser: {
    justifyContent: 'flex-end',
  },
  bubbleAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,194,26,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  resultAvatar: {
    backgroundColor: 'rgba(34,197,94,0.12)',
  },
  errorAvatar: {
    backgroundColor: 'rgba(239,68,68,0.12)',
  },
  userAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: radii.lg,
    padding: spacing.ms,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  agentBubble: {
    backgroundColor: colors.background,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  resultBubble: {
    backgroundColor: 'rgba(34,197,94,0.08)',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.2)',
  },
  errorBubble: {
    backgroundColor: colors.errorLight,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  userBubbleTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  agentBubbleTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  resultBubbleTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#22C55E',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  errorBubbleTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.error,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  userBubbleBody: {
    fontSize: typography.sizes.sm,
    fontWeight: '500',
    color: colors.textOnPrimary,
    lineHeight: 20,
  },
  agentBubbleBody: {
    fontSize: typography.sizes.sm,
    fontWeight: '500',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  resultBubbleBody: {
    fontSize: typography.sizes.sm,
    fontWeight: '500',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  errorBubbleBody: {
    fontSize: typography.sizes.sm,
    fontWeight: '500',
    color: colors.error,
    lineHeight: 20,
  },
  bubbleDetails: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    gap: 4,
  },
  bubbleDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bubbleDetailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  bubbleDetailLabelUser: {
    color: 'rgba(255,255,255,0.6)',
  },
  bubbleDetailValue: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  bubbleDetailValueUser: {
    color: colors.textOnPrimary,
  },

  // Timeline
  timelineHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.xs,
    marginBottom: spacing.sm,
  },
  timelineHintText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  timelineCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },

  // Tools & Performance
  toolsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  toolRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  toolRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  toolLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  toolIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,194,26,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolName: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  toolUsage: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  toolRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  toolDuration: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  toolStatus: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
