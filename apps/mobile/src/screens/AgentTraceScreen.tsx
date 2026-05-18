/**
 * AgentTraceScreen — 6-step agent trace timeline from DB.
 * Fetches real agent_traces by session_id or booking_id.
 */

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AppScreen, AppHeader, SectionHeader, EmptyState } from '../components/ui';
import { TimelineItem } from '../components/features';
import { getAgentTraces, getBookingTraces } from '../services/agent';
import { colors, radii, shadows, spacing, typography } from '../theme';
import type { AgentTrace } from '../../../../packages/shared/types';

// Map node names to display labels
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

export default function AgentTraceScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sessionId?: string; bookingId?: string }>();
  const [traces, setTraces] = useState<AgentTrace[]>([]);
  const [loading, setLoading] = useState(true);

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

  const totalDuration = traces.reduce((sum, t) => {
    const dur = (t as any).duration_ms || 0;
    return sum + dur;
  }, 0);

  if (loading) {
    return <AppScreen><AppHeader title="Agent Trace" onBack={() => router.back()} /><ActivityIndicator color={colors.accent} style={{ marginTop: spacing.xxxl }} /></AppScreen>;
  }

  if (!traces.length) {
    return (
      <AppScreen>
        <AppHeader title="Agent Trace" onBack={() => router.back()} />
        <EmptyState iconName="cpu" title="No trace data" message="Agent trace will appear here after an AI workflow runs." />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Agent Trace" onBack={() => router.back()} />

        <View style={[styles.summaryCard, shadows.md]}>
          <Text style={styles.summaryTitle}>🤖 AI Workflow Complete</Text>
          <Text style={styles.summaryText}>
            {traces.length} steps executed{totalDuration ? ` in ${(totalDuration / 1000).toFixed(1)}s` : ''}. All decisions are transparent and traceable.
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}><Text style={styles.metaValue}>{traces.length}</Text><Text style={styles.metaLabel}>Steps</Text></View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}><Text style={styles.metaValue}>{totalDuration ? `${(totalDuration / 1000).toFixed(1)}s` : '—'}</Text><Text style={styles.metaLabel}>Duration</Text></View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={[styles.metaValue, { color: traces.every(t => t.status === 'success') ? colors.success : colors.error }]}>
                {traces.every(t => t.status === 'success') ? '✓' : '!'}
              </Text>
              <Text style={styles.metaLabel}>{traces.every(t => t.status === 'success') ? 'Success' : 'Partial'}</Text>
            </View>
          </View>
        </View>

        <SectionHeader title="Workflow Timeline" />
        <View style={[styles.timelineCard, shadows.sm]}>
          {traces.map((trace, i) => (
            <TimelineItem
              key={trace.id || i}
              step={i + 1}
              title={NODE_LABELS[trace.node_name] || trace.action || trace.node_name}
              detail={trace.decision_reason || (trace.output as any)?.summary || trace.action}
              status={trace.status === 'success' ? 'completed' : 'failed' as any}
              isLast={i === traces.length - 1}
            />
          ))}
        </View>

        <SectionHeader title="Tools Used" />
        <View style={[styles.toolsCard, shadows.sm]}>
          {traces.map((trace, i) => {
            const toolName = trace.tool_used || NODE_TOOLS[trace.node_name] || 'System';
            return (
              <View key={trace.id || i} style={[styles.toolRow, i < traces.length - 1 && styles.toolRowBorder]}>
                <Text style={styles.toolName}>{toolName}</Text>
                <Text style={styles.toolUsage}>{NODE_LABELS[trace.node_name] || trace.action}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  summaryCard: { backgroundColor: colors.accentLight, borderRadius: radii.xl, padding: spacing.xl, marginBottom: spacing.lg },
  summaryTitle: { fontSize: typography.sizes.lg, fontWeight: typography.weights.bold, color: colors.textPrimary, marginBottom: spacing.sm },
  summaryText: { fontSize: typography.sizes.sm, color: colors.textSecondary, lineHeight: 20, marginBottom: spacing.md },
  metaRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  metaItem: { alignItems: 'center' },
  metaValue: { fontSize: typography.sizes.xl, fontWeight: typography.weights.extraBold, color: colors.textPrimary },
  metaLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: spacing.xxs },
  metaDivider: { width: 1, height: 32, backgroundColor: colors.border },
  timelineCard: { backgroundColor: colors.surface, borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.lg },
  toolsCard: { backgroundColor: colors.surface, borderRadius: radii.xl, overflow: 'hidden', marginBottom: spacing.lg },
  toolRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  toolRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  toolName: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.textPrimary },
  toolUsage: { fontSize: typography.sizes.sm, color: colors.textSecondary },
});
