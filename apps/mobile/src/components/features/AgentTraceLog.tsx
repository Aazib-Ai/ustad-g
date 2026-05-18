/**
 * AgentTraceLog — Premium live agent workflow trace component
 *
 * Shows animated step-by-step AI processing logs in a modern timeline style.
 * Each step appears with a smooth entrance animation, icon, and status indicator.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../../theme';

type FeatherIcon = React.ComponentProps<typeof Feather>['name'];

export interface TraceStep {
  id: string;
  icon: FeatherIcon;
  label: string;
  status: 'pending' | 'active' | 'done' | 'error';
}

interface AgentTraceLogProps {
  steps: TraceStep[];
}

function TraceStepItem({ step, index }: { step: TraceStep; index: number }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        delay: index * 120,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 350,
        delay: index * 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const iconColor =
    step.status === 'done'   ? '#22C55E' :
    step.status === 'active' ? colors.accent :
    step.status === 'error'  ? colors.error :
    colors.textTertiary;

  const bgColor =
    step.status === 'done'   ? 'rgba(34,197,94,0.1)' :
    step.status === 'active' ? 'rgba(255,194,26,0.12)' :
    step.status === 'error'  ? 'rgba(239,68,68,0.1)' :
    colors.background;

  const statusIcon: FeatherIcon =
    step.status === 'done'  ? 'check-circle' :
    step.status === 'error' ? 'x-circle' :
    step.icon;

  return (
    <Animated.View
      style={[
        styles.stepRow,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={[styles.stepIconWrap, { backgroundColor: bgColor }]}>
        <Feather name={statusIcon} size={13} color={iconColor} />
      </View>
      <Text
        style={[
          styles.stepLabel,
          step.status === 'done' && styles.stepDone,
          step.status === 'active' && styles.stepActive,
        ]}
      >
        {step.label}
      </Text>
      {step.status === 'active' && (
        <View style={styles.pulsingDot} />
      )}
    </Animated.View>
  );
}

export default function AgentTraceLog({ steps }: AgentTraceLogProps) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Feather name="cpu" size={12} color={colors.accent} />
        <Text style={styles.headerText}>Agent Workflow</Text>
      </View>
      {steps.map((step, i) => (
        <TraceStepItem key={step.id} step={step} index={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.ms,
    gap: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  headerText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
  },
  stepIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: colors.textTertiary,
    lineHeight: 16,
  },
  stepDone: {
    color: colors.textSecondary,
  },
  stepActive: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
});
