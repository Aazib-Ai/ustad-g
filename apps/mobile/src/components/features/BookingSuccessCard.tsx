/**
 * BookingSuccessCard — Premium booking success display
 *
 * Shown in chat after a booking is successfully created.
 * Displays booking code, provider, and status with celebration animation.
 */

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, spacing } from '../../theme';

interface BookingSuccessCardProps {
  providerName: string;
  serviceType: string;
  location: string;
  time: string;
  bookingCode: string;
  status: string; // 'confirmed' | 'pending'
  onViewBooking?: () => void;
}

export default function BookingSuccessCard({
  providerName,
  serviceType,
  location,
  time,
  bookingCode,
  status,
  onViewBooking,
}: BookingSuccessCardProps) {
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 60,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const isConfirmed = status === 'confirmed';

  return (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      {/* Success header */}
      <View style={styles.successHeader}>
        <Animated.View
          style={[
            styles.checkCircle,
            { transform: [{ scale: checkScale }] },
          ]}
        >
          <Feather name="check" size={22} color="#FFF" />
        </Animated.View>
        <Text style={styles.successTitle}>
          {isConfirmed ? 'Booking Confirmed! 🎉' : 'Booking Request Sent! 📤'}
        </Text>
        <Text style={styles.successSubtitle}>
          {isConfirmed
            ? `Your booking with ${providerName} is confirmed for ${time.toLowerCase()}.`
            : `Your booking request has been sent to ${providerName}. You will be notified once the provider confirms.`
          }
        </Text>
      </View>

      {/* Booking details */}
      <View style={styles.detailsCard}>
        <View style={styles.codeRow}>
          <Text style={styles.codeLabel}>Booking Code</Text>
          <View style={styles.codeBadge}>
            <Text style={styles.codeValue}>{bookingCode}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.detailRow}>
          <Feather name="user" size={12} color={colors.textTertiary} />
          <Text style={styles.detailLabel}>Provider</Text>
          <Text style={styles.detailValue}>{providerName}</Text>
        </View>
        <View style={styles.detailRow}>
          <Feather name="tool" size={12} color={colors.textTertiary} />
          <Text style={styles.detailLabel}>Service</Text>
          <Text style={styles.detailValue}>{serviceType}</Text>
        </View>
        <View style={styles.detailRow}>
          <Feather name="map-pin" size={12} color={colors.textTertiary} />
          <Text style={styles.detailLabel}>Location</Text>
          <Text style={styles.detailValue}>{location}</Text>
        </View>
        <View style={styles.detailRow}>
          <Feather name="clock" size={12} color={colors.textTertiary} />
          <Text style={styles.detailLabel}>When</Text>
          <Text style={styles.detailValue}>{time}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.statusRow}>
          <View style={[
            styles.statusBadge,
            isConfirmed ? styles.statusConfirmed : styles.statusPending,
          ]}>
            <View style={[
              styles.statusDot,
              { backgroundColor: isConfirmed ? '#22C55E' : colors.accent },
            ]} />
            <Text style={[
              styles.statusText,
              { color: isConfirmed ? '#22C55E' : colors.accent },
            ]}>
              {isConfirmed ? 'Confirmed' : 'Pending Confirmation'}
            </Text>
          </View>
        </View>
      </View>

      {/* View booking button */}
      {onViewBooking && (
        <Pressable style={styles.viewBtn} onPress={onViewBooking}>
          <Feather name="external-link" size={13} color={colors.accent} />
          <Text style={styles.viewBtnText}>View Booking Details</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FEFEFE',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#22C55E',
    padding: 16,
    marginTop: 8,
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },

  // Header
  successHeader: {
    alignItems: 'center',
    marginBottom: 14,
  },
  checkCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
  },
  successSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },

  // Details
  detailsCard: {
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: 14,
    padding: 12,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  codeLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
  },
  codeBadge: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  codeValue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.5,
  },

  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 8,
  },

  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 3,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
    width: 55,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },

  statusRow: {
    alignItems: 'flex-start',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusConfirmed: {
    backgroundColor: 'rgba(34,197,94,0.1)',
  },
  statusPending: {
    backgroundColor: 'rgba(255,194,26,0.1)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },

  // View button
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    backgroundColor: 'rgba(255,194,26,0.08)',
    borderRadius: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,194,26,0.2)',
  },
  viewBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent,
  },
});
