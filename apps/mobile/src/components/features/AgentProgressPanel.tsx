/**
 * AgentProgressPanel — Premium animated agentic search flow UI
 *
 * Shows an animated timeline of agent steps with real-time status updates:
 *   - pending → active → completed → failed/skipped
 *
 * Features:
 *   - Smooth entrance animations (fade + slide)
 *   - Pulsing dots for active steps
 *   - Checkmarks for completed steps
 *   - Rotating spinner for active processing
 *   - Timeline connector lines
 *   - Detected entity tags (service, location, time, language)
 *   - Yellow/orange gradient matching Ustad G theme
 *   - Mobile-first card-based design
 */

import React, { useEffect, useRef, memo } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, spacing } from '../../theme';

// ─── Types ─────────────────────────────────────────────────────────

type FeatherIcon = React.ComponentProps<typeof Feather>['name'];

export type AgentStepStatus = 'pending' | 'active' | 'completed' | 'failed' | 'skipped';

export interface AgentStep {
  id: string;
  icon: FeatherIcon;
  title: string;
  details?: string[];          // sub-bullets shown below the title
  status: AgentStepStatus;
}

export interface DetectedEntity {
  label: string;
  value: string;
  icon: FeatherIcon;
}

interface AgentProgressPanelProps {
  steps: AgentStep[];
  entities?: DetectedEntity[];
  title?: string;
}

// ─── Single Step Row ───────────────────────────────────────────────

const StepRow = memo(function StepRow({
  step,
  index,
  isLast,
}: {
  step: AgentStep;
  index: number;
  isLast: boolean;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(16)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay: index * 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Spin animation for active state
  useEffect(() => {
    if (step.status === 'active') {
      const loop = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      loop.start();

      // Pulse for active dot
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.4,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();

      return () => {
        loop.stop();
        pulseLoop.stop();
      };
    } else {
      spinAnim.setValue(0);
      pulseAnim.setValue(1);
    }
  }, [step.status]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // Color mappings
  const iconColor =
    step.status === 'completed' ? '#22C55E' :
    step.status === 'active'    ? colors.accent :
    step.status === 'failed'    ? '#EF4444' :
    step.status === 'skipped'   ? colors.textTertiary :
    colors.textTertiary;

  const iconBgColor =
    step.status === 'completed' ? 'rgba(34,197,94,0.12)' :
    step.status === 'active'    ? 'rgba(255,194,26,0.15)' :
    step.status === 'failed'    ? 'rgba(239,68,68,0.12)' :
    step.status === 'skipped'   ? 'rgba(0,0,0,0.04)' :
    'rgba(0,0,0,0.04)';

  const lineColor =
    step.status === 'completed' ? '#22C55E' :
    step.status === 'active'    ? colors.accent :
    'rgba(0,0,0,0.08)';

  const titleColor =
    step.status === 'completed' ? colors.textPrimary :
    step.status === 'active'    ? colors.textPrimary :
    step.status === 'failed'    ? '#EF4444' :
    colors.textTertiary;

  // Status icon
  const statusIcon: FeatherIcon =
    step.status === 'completed' ? 'check-circle' :
    step.status === 'failed'    ? 'x-circle' :
    step.status === 'skipped'   ? 'minus-circle' :
    step.status === 'active'    ? 'loader' :
    step.icon;

  return (
    <Animated.View
      style={[
        styles.stepContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {/* Timeline column */}
      <View style={styles.timelineCol}>
        {/* Icon circle */}
        <View style={[styles.iconCircle, { backgroundColor: iconBgColor }]}>
          {step.status === 'active' ? (
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Feather name="loader" size={14} color={iconColor} />
            </Animated.View>
          ) : (
            <Feather name={statusIcon} size={14} color={iconColor} />
          )}
        </View>

        {/* Connector line */}
        {!isLast && (
          <View style={[styles.connectorLine, { backgroundColor: lineColor }]} />
        )}
      </View>

      {/* Content column */}
      <View style={styles.contentCol}>
        <View style={styles.titleRow}>
          <Text style={[styles.stepTitle, { color: titleColor }]}>
            {step.title}
          </Text>
          {step.status === 'active' && (
            <Animated.View style={[styles.activePulse, { transform: [{ scale: pulseAnim }] }]} />
          )}
        </View>

        {/* Detail bullets */}
        {step.details && step.details.length > 0 && step.status !== 'pending' && (
          <View style={styles.detailsContainer}>
            {step.details.map((detail, i) => (
              <View key={i} style={styles.detailRow}>
                <View style={[
                  styles.detailDot,
                  {
                    backgroundColor:
                      step.status === 'completed' ? '#22C55E' :
                      step.status === 'active' ? colors.accent :
                      colors.textTertiary,
                  },
                ]} />
                <Text style={[
                  styles.detailText,
                  {
                    color: step.status === 'completed' ? colors.textSecondary :
                           step.status === 'active' ? colors.textPrimary :
                           colors.textTertiary,
                  },
                ]}>
                  {detail}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </Animated.View>
  );
});

// ─── Entity Tag ────────────────────────────────────────────────────

function EntityTag({ entity }: { entity: DetectedEntity }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.entityTag,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <Feather name={entity.icon} size={11} color={colors.accent} />
      <Text style={styles.entityLabel}>{entity.label}:</Text>
      <Text style={styles.entityValue}>{entity.value}</Text>
    </Animated.View>
  );
}

// ─── Main Panel ────────────────────────────────────────────────────

function AgentProgressPanel({
  steps,
  entities,
  title = 'Agent is working...',
}: AgentProgressPanelProps) {
  const headerFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(headerFade, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  const allDone = steps.every((s) => s.status === 'completed' || s.status === 'skipped');
  const hasActive = steps.some((s) => s.status === 'active');

  return (
    <Animated.View style={[styles.panel, { opacity: headerFade }]}>
      {/* Header */}
      <View style={styles.panelHeader}>
        <View style={styles.panelHeaderLeft}>
          <View style={[styles.headerIcon, allDone && styles.headerIconDone]}>
            <Feather
              name={allDone ? 'check-circle' : 'cpu'}
              size={14}
              color={allDone ? '#22C55E' : colors.accent}
            />
          </View>
          <Text style={styles.panelTitle}>
            {allDone ? 'Search Complete' : title}
          </Text>
        </View>
        {hasActive && (
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        )}
      </View>

      {/* Detected entities */}
      {entities && entities.length > 0 && (
        <View style={styles.entitiesRow}>
          {entities.map((e, i) => (
            <EntityTag key={i} entity={e} />
          ))}
        </View>
      )}

      {/* Steps timeline */}
      <View style={styles.stepsContainer}>
        {steps.map((step, i) => (
          <StepRow
            key={step.id}
            step={step}
            index={i}
            isLast={i === steps.length - 1}
          />
        ))}
      </View>
    </Animated.View>
  );
}

export default memo(AgentProgressPanel);

// ─── Styles ────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#FEFEFE',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginTop: 6,
    marginBottom: 4,
    // Subtle shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  // Header
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  panelHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,194,26,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIconDone: {
    backgroundColor: 'rgba(34,197,94,0.12)',
  },
  panelTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,194,26,0.1)',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  liveText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.accent,
    letterSpacing: 0.8,
  },

  // Entities
  entitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
    paddingLeft: 2,
  },
  entityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,194,26,0.08)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,194,26,0.15)',
  },
  entityLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  entityValue: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textPrimary,
  },

  // Steps
  stepsContainer: {
    paddingLeft: 2,
  },
  stepContainer: {
    flexDirection: 'row',
    minHeight: 36,
  },

  // Timeline column
  timelineCol: {
    width: 32,
    alignItems: 'center',
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  connectorLine: {
    width: 2,
    flex: 1,
    minHeight: 8,
    borderRadius: 1,
    marginVertical: 2,
  },

  // Content column
  contentCol: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 28,
  },
  stepTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 17,
    flex: 1,
  },
  activePulse: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.accent,
  },

  // Details
  detailsContainer: {
    marginTop: 3,
    gap: 3,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingLeft: 2,
  },
  detailDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 5,
  },
  detailText: {
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15,
    flex: 1,
  },
});
