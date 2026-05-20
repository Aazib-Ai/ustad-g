/**
 * AIChatScreen Styles — Premium AI Service Assistant
 */

import { StyleSheet } from 'react-native';
import { colors, radii, spacing, typography } from '../theme';

export default StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },

  /* ── Header ── */
  headerSafe: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: spacing.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hLogoWrap: { position: 'relative', width: 42, height: 42 },
  hLogoOnline: {
    position: 'absolute', bottom: 0, right: 0,
    width: 12, height: 12, borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2, borderColor: colors.surface,
  },
  hInfo: { flex: 1 },
  hTitle: {
    fontSize: 15, fontWeight: '800',
    color: colors.textPrimary, letterSpacing: -0.3,
  },
  hSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
  hOnlineDot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E',
  },
  hSub: { fontSize: 11, color: colors.textTertiary, fontWeight: '500' },
  hActions: { flexDirection: 'row', gap: 8 },
  hActionBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute', top: 7, right: 8,
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: '#FF3B30',
  },

  /* ── Messages ── */
  msgList: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
  },
  msgRow: { marginBottom: spacing.md, alignItems: 'flex-start' },
  msgRowUser: { alignItems: 'flex-end' },

  /* AI group */
  aiGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    maxWidth: '85%',
    gap: spacing.sm,
  },
  gAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, marginTop: 2,
    overflow: 'visible',
  },
  gAvatarOnline: {
    position: 'absolute', bottom: -1, right: -1,
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#22C55E',
    borderWidth: 2, borderColor: colors.surface,
  },

  /* Bubbles */
  bubbleWrap: { flex: 1 },
  bubble: { padding: spacing.ms },
  aiBubble: {
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    borderBottomLeftRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04, shadowRadius: 8,
    elevation: 2,
  },
  userBubble: {
    backgroundColor: '#0B0B0B',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 6,
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 4,
    elevation: 2,
  },
  aiText: {
    fontSize: 14, color: colors.textPrimary,
    lineHeight: 21, fontWeight: '500',
  },
  userText: {
    fontSize: 14, color: '#FFFFFF',
    lineHeight: 21, fontWeight: '500',
  },
  msgTime: {
    fontSize: 10, color: colors.textTertiary,
    marginTop: 4, fontWeight: '400',
  },

  /* STANDALONE TIMELINE CARDS WRAPPER */
  cardsWrap: {
    marginTop: spacing.sm,
    gap: spacing.sm,
    width: '100%',
  },

  /* Action button inside AI bubble */
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: spacing.sm,
    backgroundColor: colors.accentLight,
    paddingVertical: 9, paddingHorizontal: spacing.md,
    borderRadius: 12,
  },
  actionBtnText: {
    flex: 1, color: colors.primary,
    fontWeight: '700', fontSize: 13,
  },

  /* Merged suggested actions container inside AI speech bubble */
  bubbleOptionsContainer: {
    width: '100%',
  },
  bubbleOptionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F7F1E7',
  },
  bubbleOptionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bubbleOptionsTitle: {
    fontSize: 9,
    fontWeight: '800',
    color: '#8A8A8A',
    letterSpacing: 0.5,
  },
  bubbleSuggestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  chip: {
    paddingVertical: 7, paddingHorizontal: 13,
    borderRadius: 999, backgroundColor: '#F7F4EC', // Cream background for inverted feel inside white card
    borderWidth: 1, borderColor: '#EFE5D4',
    flexDirection: 'row', alignItems: 'center', gap: 5,
  },
  chipText: {
    fontSize: 11, color: colors.textPrimary, fontWeight: '700',
  },

  /* Quick action chips bar above input */
  quickChipsBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    maxHeight: 44,
  },
  quickChipsScroll: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignItems: 'center',
  },
  quickChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 5, paddingHorizontal: 12,
    borderRadius: 999, backgroundColor: colors.background,
    borderWidth: 1, borderColor: colors.border,
    marginRight: 6,
    height: 30,
  },
  quickChipActive: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  quickChipText: {
    fontSize: 12, fontWeight: '600', color: colors.textPrimary,
  },

  /* Thinking state */
  thinkingRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    gap: spacing.sm, marginBottom: spacing.md,
  },
  thinkingBubble: {
    flexDirection: 'row', alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderBottomRightRadius: 18,
    borderBottomLeftRadius: 6,
    borderWidth: 1, borderColor: colors.border,
    paddingHorizontal: 16, paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04, shadowRadius: 8,
    elevation: 2,
  },
  thinkingText: {
    fontSize: 12, color: colors.textSecondary, fontWeight: '500',
  },

  /* Voice card */
  voiceCard: {
    backgroundColor: colors.surface, borderRadius: 20,
    borderWidth: 1, borderColor: colors.border,
    padding: spacing.md, marginBottom: spacing.md,
    alignItems: 'center', gap: spacing.xs,
  },
  voiceLabel: {
    fontSize: 13, color: colors.textSecondary,
    fontWeight: '500', textAlign: 'center',
  },
  voiceTimer: {
    fontSize: 16, fontWeight: '700',
    color: colors.accent, letterSpacing: 2,
  },

  /* ── Input bar ── */
  inputBarOuter: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05, shadowRadius: 8,
    elevation: 10,
  },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end',
    gap: 8, paddingHorizontal: spacing.md,
    paddingTop: 12, paddingBottom: 12,
  },
  inputWrapper: {
    flex: 1, flexDirection: 'row', alignItems: 'flex-end',
    backgroundColor: colors.background,
    borderRadius: 24, borderWidth: 1, borderColor: colors.border,
    paddingRight: 4, minHeight: 46,
  },
  inputWrapperFocused: {
    borderColor: colors.accent,
    backgroundColor: '#FFFDF5',
  },
  input: {
    flex: 1, fontSize: 14,
    color: colors.textPrimary,
    maxHeight: 100, minHeight: 46,
    paddingVertical: 12, paddingHorizontal: spacing.md,
    fontWeight: '500',
  },
  sendBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 5, marginRight: 3,
  },
  sendBtnOff: {
    backgroundColor: 'transparent',
  },
  micBtn: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 8,
    elevation: 6,
  },
  micBtnRecording: {
    backgroundColor: '#EF4444',
    shadowColor: '#EF4444',
    shadowOpacity: 0.5,
  },

  /* Empty state */
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16, borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg, marginTop: spacing.sm,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.ms,
  },
  emptyTitle: {
    fontSize: 15, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 4,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 13, color: colors.textSecondary,
    textAlign: 'center', lineHeight: 19,
  },
  emptySuggestRow: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 6, marginTop: spacing.ms, justifyContent: 'center',
  },
});
