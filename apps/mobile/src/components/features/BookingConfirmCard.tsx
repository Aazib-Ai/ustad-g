/**
 * BookingConfirmCard — Premium inline booking confirmation card
 *
 * Shown in chat when user selects a provider and needs to confirm.
 * Displays provider summary + service details + confirm/cancel buttons.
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
import { colors, spacing, shadows } from '../../theme';

interface BookingConfirmCardProps {
  providerName: string;
  serviceType: string;
  location: string;
  time: string;
  rating: number;
  distance?: string;
  priceMin?: number;
  priceMax?: number;
  verified: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onShowOtherOptions?: () => void;
  isLoading?: boolean;
}

export default function BookingConfirmCard({
  providerName,
  serviceType,
  location,
  time,
  rating,
  distance,
  priceMin,
  priceMax,
  verified,
  onConfirm,
  onCancel,
  onShowOtherOptions,
  isLoading,
}: BookingConfirmCardProps) {
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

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
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Feather name="calendar" size={16} color={colors.accent} />
        </View>
        <Text style={styles.headerTitle}>Confirm Booking</Text>
      </View>

      {/* Provider info */}
      <View style={styles.providerRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{providerName.charAt(0)}</Text>
          {verified && (
            <View style={styles.verifiedBadge}>
              <Feather name="check" size={7} color="#FFF" />
            </View>
          )}
        </View>
        <View style={styles.providerInfo}>
          <Text style={styles.providerName} numberOfLines={1}>{providerName}</Text>
          <View style={styles.ratingRow}>
            <Feather name="star" size={11} color={colors.accent} />
            <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
            {distance && (
              <>
                <View style={styles.dot} />
                <Feather name="map-pin" size={10} color={colors.textTertiary} />
                <Text style={styles.metaText}>{distance}</Text>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Details */}
      <View style={styles.detailsGrid}>
        <View style={styles.detailItem}>
          <Feather name="tool" size={12} color={colors.textTertiary} />
          <Text style={styles.detailLabel}>Service</Text>
          <Text style={styles.detailValue}>{serviceType}</Text>
        </View>
        <View style={styles.detailItem}>
          <Feather name="map-pin" size={12} color={colors.textTertiary} />
          <Text style={styles.detailLabel}>Location</Text>
          <Text style={styles.detailValue} numberOfLines={1}>{location}</Text>
        </View>
        <View style={styles.detailItem}>
          <Feather name="clock" size={12} color={colors.textTertiary} />
          <Text style={styles.detailLabel}>When</Text>
          <Text style={styles.detailValue}>{time}</Text>
        </View>
        {priceMin != null && (
          <View style={styles.detailItem}>
            <Feather name="tag" size={12} color={colors.textTertiary} />
            <Text style={styles.detailLabel}>Estimate</Text>
            <Text style={styles.detailValue}>
              PKR {priceMin.toLocaleString()}{priceMax ? `–${priceMax.toLocaleString()}` : '+'}
            </Text>
          </View>
        )}
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Confirmation text */}
      <Text style={styles.confirmText}>
        Should I confirm this booking?
      </Text>

      {/* Show other options button */}
      {onShowOtherOptions && (
        <Pressable
          style={[styles.otherBtn, isLoading && styles.btnDisabled]}
          onPress={onShowOtherOptions}
          disabled={isLoading}
        >
          <Feather name="refresh-cw" size={12} color={colors.accentDeep} style={{ marginRight: 6 }} />
          <Text style={styles.otherBtnText}>Aur options dikhao 🔄</Text>
        </Pressable>
      )}

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <Pressable
          style={[styles.cancelBtn, isLoading && styles.btnDisabled]}
          onPress={onCancel}
          disabled={isLoading}
        >
          <Feather name="x" size={14} color={colors.textSecondary} />
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
        <Pressable
          style={[styles.confirmBtn, isLoading && styles.btnDisabled]}
          onPress={onConfirm}
          disabled={isLoading}
        >
          {isLoading ? (
            <Text style={styles.confirmBtnText}>Booking...</Text>
          ) : (
            <>
              <Feather name="check" size={14} color={colors.primary} />
              <Text style={styles.confirmBtnText}>Confirm Booking</Text>
            </>
          )}
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FEFEFE',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.accent,
    padding: 14,
    marginTop: 8,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  headerIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,194,26,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },

  // Provider row
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: 12,
    padding: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.accentDeep,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  providerInfo: { flex: 1 },
  providerName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.textTertiary,
    marginHorizontal: 3,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textSecondary,
  },

  // Details grid
  detailsGrid: {
    gap: 8,
    marginBottom: 10,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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

  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: 10,
  },

  confirmText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 10,
  },

  // Action buttons
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  confirmBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 10,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  otherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFDF5',
    borderWidth: 1,
    borderColor: '#FFE082',
    borderRadius: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  otherBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.accentDeep,
  },
});
