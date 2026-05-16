/**
 * AgentTraceScreen — 6-step agent trace timeline.
 *
 * AGENTS.md Section 13: Shows the full agentic workflow:
 *   1. Intent Parsed
 *   2. Location Resolved
 *   3. Providers Found
 *   4. Ranked Options
 *   5. Booking Created
 *   6. Reminder Scheduled
 */

import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppScreen, AppHeader, SectionHeader } from '../components/ui';
import { TimelineItem } from '../components/features';
import { colors, radii, shadows, spacing, typography } from '../theme';

const TRACE_STEPS = [
  {
    title: 'Intent Parsed',
    detail: 'AC Technician | G-13, Islamabad | Tomorrow Morning | Roman Urdu',
    status: 'completed' as const,
  },
  {
    title: 'Location Resolved',
    detail: 'G-13 → 33.6310°N, 72.9635°E (Google Geocoding)',
    status: 'completed' as const,
  },
  {
    title: 'Providers Found',
    detail: '3 active AC Technicians within 5km radius',
    status: 'completed' as const,
  },
  {
    title: 'Ranked Options',
    detail: 'CoolTech AC Services — Score: 98 (rating 30% + distance 25% + availability 25%)',
    status: 'completed' as const,
  },
  {
    title: 'Booking Created',
    detail: 'UG-2026-001234 | Tomorrow 9:00 AM | Slot marked as booked',
    status: 'completed' as const,
  },
  {
    title: 'Reminder Scheduled',
    detail: 'In-app reminder set for 8:30 AM tomorrow',
    status: 'completed' as const,
  },
];

export default function AgentTraceScreen() {
  const router = useRouter();

  return (
    <AppScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <AppHeader title="Agent Trace" onBack={() => router.back()} />

        {/* Summary Card */}
        <View style={[styles.summaryCard, shadows.md]}>
          <Text style={styles.summaryTitle}>🤖 AI Workflow Complete</Text>
          <Text style={styles.summaryText}>
            6 steps executed in 2.3 seconds. All decisions are transparent and traceable.
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Text style={styles.metaValue}>6</Text>
              <Text style={styles.metaLabel}>Steps</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={styles.metaValue}>2.3s</Text>
              <Text style={styles.metaLabel}>Duration</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Text style={[styles.metaValue, { color: colors.success }]}>✓</Text>
              <Text style={styles.metaLabel}>Success</Text>
            </View>
          </View>
        </View>

        {/* Timeline */}
        <SectionHeader title="Workflow Timeline" />
        <View style={[styles.timelineCard, shadows.sm]}>
          {TRACE_STEPS.map((step, i) => (
            <TimelineItem
              key={i}
              step={i + 1}
              title={step.title}
              detail={step.detail}
              status={step.status}
              isLast={i === TRACE_STEPS.length - 1}
            />
          ))}
        </View>

        {/* Tools Used */}
        <SectionHeader title="Tools Used" />
        <View style={[styles.toolsCard, shadows.sm]}>
          {[
            { name: 'Groq (Llama 3.3)', usage: 'Intent parsing' },
            { name: 'Google Geocoding', usage: 'Location resolution' },
            { name: 'Supabase Query', usage: 'Provider discovery' },
            { name: 'Google Distance Matrix', usage: 'Distance calculation' },
            { name: 'Deterministic Ranker', usage: 'Provider scoring' },
            { name: 'NVIDIA NIM', usage: 'Explanation generation' },
          ].map((tool, i) => (
            <View key={i} style={[styles.toolRow, i < 5 && styles.toolRowBorder]}>
              <Text style={styles.toolName}>{tool.name}</Text>
              <Text style={styles.toolUsage}>{tool.usage}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 100 },
  summaryCard: {
    backgroundColor: colors.accentLight,
    borderRadius: radii.xl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
  },
  summaryTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  summaryText: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing.md,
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
  metaLabel: { fontSize: typography.sizes.xs, color: colors.textSecondary, marginTop: spacing.xxs },
  metaDivider: { width: 1, height: 32, backgroundColor: colors.border },
  timelineCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  toolsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  toolRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  toolRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  toolName: { fontSize: typography.sizes.sm, fontWeight: typography.weights.bold, color: colors.textPrimary },
  toolUsage: { fontSize: typography.sizes.sm, color: colors.textSecondary },
});
