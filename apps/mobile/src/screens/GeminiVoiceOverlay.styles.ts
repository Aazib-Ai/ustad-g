/**
 * GeminiVoiceOverlay.styles.ts — Premium Voice Call UI Styles
 *
 * Design: warm cream background, floating cards, yellow accent,
 * large central mic button, animated waveform strip.
 * AGENTS.md §15: Apple-style, minimal, premium.
 */

import { StyleSheet, Platform } from 'react-native';
import { colors, radii, spacing, typography } from '../theme';

export default StyleSheet.create({
  // ── Root ─────────────────────────────────────────────────────────
  root: {
    flex: 1,
    backgroundColor: '#F7F4EC',   // warm cream
  },

  // ── Safe area wrapper ────────────────────────────────────────────
  safeArea: {
    flex: 1,
  },

  // ── Header ───────────────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerCenter: {
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textTertiary,
    marginTop: 1,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  statusDotCircle: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusDotText: {
    fontSize: 11,
    fontWeight: '600',
  },

  // ── Scroll content ───────────────────────────────────────────────
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },

  // ── Connecting state ─────────────────────────────────────────────
  connectingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxxl,
  },
  connectingIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,194,26,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,194,26,0.25)',
  },
  connectingText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  connectingSubtext: {
    fontSize: 13,
    color: colors.textTertiary,
    fontWeight: '500',
  },

  // ── Agent steps strip ────────────────────────────────────────────
  stepsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    padding: spacing.ms,
    marginBottom: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 6,
  },
  stepIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepIconPending: { backgroundColor: 'rgba(0,0,0,0.06)' },
  stepIconActive:  { backgroundColor: 'rgba(255,194,26,0.15)' },
  stepIconDone:    { backgroundColor: 'rgba(34,197,94,0.12)' },
  stepIconFailed:  { backgroundColor: 'rgba(239,68,68,0.1)' },
  stepText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  stepTextPending: { color: colors.textTertiary },
  stepTextActive:  { color: colors.textPrimary },
  stepTextDone:    { color: '#22C55E' },
  stepTextFailed:  { color: colors.error },

  // ── Transcript card ───────────────────────────────────────────────
  transcriptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    marginBottom: spacing.sm,
    overflow: 'hidden',
    minHeight: 160,
    maxHeight: 240,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  transcriptLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: spacing.ms,
    paddingTop: spacing.sm,
    paddingBottom: 4,
  },

  // ── Provider cards section ───────────────────────────────────────
  providersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.xs,
    marginTop: spacing.xs,
  },
  providersHeaderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  providersHeaderText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  providersHeaderCount: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  providerHint: {
    fontSize: 11,
    color: colors.textTertiary,
    fontWeight: '500',
    marginBottom: spacing.sm,
    fontStyle: 'italic',
  },

  // ── Booking success card (voice-specific override) ───────────────
  bookingSuccessBanner: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    padding: spacing.md,
    marginBottom: spacing.sm,
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  bookingSuccessEmoji: {
    fontSize: 36,
    marginBottom: 4,
  },
  bookingSuccessTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#15803D',
    textAlign: 'center',
  },
  bookingSuccessCode: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
  },
  bookingSuccessDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
  },
  bookingSuccessBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#15803D',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    marginTop: 4,
  },
  bookingSuccessBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ── Error state ───────────────────────────────────────────────────
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#EF4444',
    lineHeight: 19,
  },

  // ── Bottom control bar ────────────────────────────────────────────
  controlBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 12,
  },

  // Waveform strip inside control bar
  waveformStrip: {
    height: 56,
    marginBottom: spacing.ms,
    backgroundColor: 'rgba(0,0,0,0.02)',
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'center',
  },

  // Control buttons row
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // Side buttons (mute, end)
  sideBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,0,0,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideBtnActive: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  sideBtnLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  sideBtnWrapper: {
    alignItems: 'center',
    gap: 4,
  },

  // Central mic button
  micWrapper: {
    alignItems: 'center',
    gap: 4,
  },
  micOuterRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micInnerRing: {
    width: 86,
    height: 86,
    borderRadius: 43,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micBtn: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 8,
  },
  micBtnIdle: {
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
  },
  micBtnUser: {
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.55,
  },
  micBtnGemini: {
    backgroundColor: colors.primary,
    shadowColor: '#000',
    shadowOpacity: 0.25,
  },
  micBtnMuted: {
    backgroundColor: '#EF4444',
    shadowColor: '#EF4444',
    shadowOpacity: 0.3,
  },
  micLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
