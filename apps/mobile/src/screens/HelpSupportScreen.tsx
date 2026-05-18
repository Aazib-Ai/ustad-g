/**
 * HelpSupportScreen — Profile sub-screen
 * Help & FAQ, dynamically shows content for users vs service providers.
 * Uses profile.role to determine which FAQ section to display.
 * Consistent design tokens & locked header pattern.
 */

import React, { useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import LockedHeader from '../components/ui/LockedHeader';
import { useAuthStore } from '../store/authStore';
import {
  colors,
  radii,
  shadows,
  spacing,
  typography,
  LIST_BOTTOM_PADDING,
} from '../theme';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface FAQ {
  question: string;
  answer: string;
}

interface HelpCategory {
  icon: FeatherIconName;
  label: string;
  description: string;
}

// ── Role-specific FAQs ──────────────────────────────────────────────
const CUSTOMER_FAQS: FAQ[] = [
  {
    question: 'How do I book a service?',
    answer: 'You can book a service by tapping on the AI chat, describing what you need in text or voice, and our AI will match you with the best available provider. You can also browse categories from the home screen.',
  },
  {
    question: 'How do I cancel a booking?',
    answer: 'Go to My Bookings, tap on the booking you want to cancel, then press the "Cancel" button. Cancellations made more than 1 hour before the scheduled time are free of charge.',
  },
  {
    question: 'How are providers verified?',
    answer: 'All providers go through a thorough verification process including CNIC verification, skill assessment, and background checks. Verified providers display a blue verification badge.',
  },
  {
    question: 'What payment methods are accepted?',
    answer: 'We currently support cash on delivery. Digital payment methods including JazzCash, EasyPaisa, and card payments are coming soon.',
  },
  {
    question: 'How does the trust score work?',
    answer: 'Trust scores are calculated based on customer reviews, job completion rate, on-time arrival rate, and overall professionalism. Higher scores indicate more reliable providers.',
  },
  {
    question: 'Can I request a specific provider?',
    answer: 'Yes! If you\'ve had a great experience with a provider, you can find them in your booking history and request them again directly.',
  },
];

const PROVIDER_FAQS: FAQ[] = [
  {
    question: 'How do I receive new job requests?',
    answer: 'Job requests appear in your Provider Portal dashboard. You\'ll receive push notifications for new bookings in your area and service category. Make sure notifications are enabled.',
  },
  {
    question: 'How do I improve my trust score?',
    answer: 'Complete jobs on time, maintain professionalism, respond to queries promptly, and ensure customer satisfaction. Your trust score is based on reviews, completion rate, and on-time rate.',
  },
  {
    question: 'How and when do I get paid?',
    answer: 'Payment is collected from the customer at the time of service. The full amount goes to you minus the platform fee. Digital payments will be available soon with weekly settlements.',
  },
  {
    question: 'Can I set my service area?',
    answer: 'Yes, you can set your preferred service areas during profile setup. You\'ll only receive job requests from within your chosen areas. You can update this anytime from Settings.',
  },
  {
    question: 'What if I need to cancel a job?',
    answer: 'You can cancel a job from the Provider Portal, but frequent cancellations will negatively impact your trust score and ranking. Please only cancel when absolutely necessary.',
  },
  {
    question: 'How do I update my services and pricing?',
    answer: 'Go to Provider Portal → My Services to update your service offerings, availability schedule, and pricing. Changes take effect immediately.',
  },
];

const HELP_CATEGORIES: HelpCategory[] = [
  { icon: 'message-circle', label: 'Live Chat', description: 'Chat with our support team' },
  { icon: 'phone', label: 'Call Support', description: '+92 51 111 8783' },
  { icon: 'mail', label: 'Email Us', description: 'support@ustadg.pk' },
  { icon: 'file-text', label: 'Terms of Service', description: 'Read our terms' },
];

// ── Accordion Item ──────────────────────────────────────────────────
function FAQItem({ faq, isLast }: { faq: FAQ; isLast: boolean }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Pressable
      style={[f.item, !isLast && f.itemDivider]}
      onPress={() => setExpanded(!expanded)}
    >
      <View style={f.questionRow}>
        <Text style={f.question}>{faq.question}</Text>
        <View style={[f.chevron, expanded && f.chevronOpen]}>
          <Feather
            name="chevron-down"
            size={16}
            color={expanded ? colors.accent : colors.textTertiary}
          />
        </View>
      </View>
      {expanded && (
        <Text style={f.answer}>{faq.answer}</Text>
      )}
    </Pressable>
  );
}

const f = StyleSheet.create({
  item: { paddingVertical: 14, paddingHorizontal: spacing.md },
  itemDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  questionRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
  },
  question: {
    flex: 1, fontSize: typography.sizes.sm, fontWeight: '600',
    color: colors.textPrimary, lineHeight: 20,
  },
  chevron: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: colors.background,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  chevronOpen: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accentSoft,
    transform: [{ rotate: '180deg' }],
  },
  answer: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textSecondary, lineHeight: 20,
    marginTop: spacing.sm,
    paddingRight: spacing.xl,
  },
});

// ── Main Screen ─────────────────────────────────────────────────────
export default function HelpSupportScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const isProvider = profile?.role === 'provider';

  const faqs = isProvider ? PROVIDER_FAQS : CUSTOMER_FAQS;
  const [activeTab, setActiveTab] = useState<'faq' | 'contact'>('faq');

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ══ LOCKED HEADER ══════════════════════════════════════════════ */}
      <SafeAreaView style={s.headerSafe} edges={['top']}>
        <LockedHeader
          title="Help & Support"
          subtitle={isProvider ? 'Provider Support' : 'Customer Support'}
          showBack={true}
          showBell={false}
        />

        {/* Tab chips */}
        <View style={s.tabs}>
          <Pressable
            style={[s.tab, activeTab === 'faq' && s.tabActive]}
            onPress={() => setActiveTab('faq')}
          >
            <Feather
              name="book-open"
              size={14}
              color={activeTab === 'faq' ? colors.textOnPrimary : colors.textSecondary}
            />
            <Text style={[s.tabText, activeTab === 'faq' && s.tabTextActive]}>FAQs</Text>
          </Pressable>
          <Pressable
            style={[s.tab, activeTab === 'contact' && s.tabActive]}
            onPress={() => setActiveTab('contact')}
          >
            <Feather
              name="headphones"
              size={14}
              color={activeTab === 'contact' ? colors.textOnPrimary : colors.textSecondary}
            />
            <Text style={[s.tabText, activeTab === 'contact' && s.tabTextActive]}>Contact Us</Text>
          </Pressable>
        </View>
      </SafeAreaView>

      {/* ══ CONTENT ════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: LIST_BOTTOM_PADDING }]}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'faq' ? (
          <>
            {/* Role indicator */}
            <View style={[s.roleBanner, shadows.sm]}>
              <View style={s.roleIcon}>
                <Feather
                  name={isProvider ? 'briefcase' : 'user'}
                  size={18}
                  color={colors.accent}
                />
              </View>
              <View style={s.roleInfo}>
                <Text style={s.roleLabel}>
                  {isProvider ? 'PROVIDER HELP' : 'CUSTOMER HELP'}
                </Text>
                <Text style={s.roleSub}>
                  Showing FAQs relevant to your role as {isProvider ? 'a service provider' : 'a customer'}
                </Text>
              </View>
            </View>

            {/* FAQ List */}
            <View style={[s.faqCard, shadows.sm]}>
              {faqs.map((faq, idx) => (
                <FAQItem
                  key={idx}
                  faq={faq}
                  isLast={idx === faqs.length - 1}
                />
              ))}
            </View>

            {/* Still need help card */}
            <View style={[s.helpCard, shadows.sm]}>
              <View style={s.helpCardIcon}>
                <Feather name="message-circle" size={24} color={colors.accent} />
              </View>
              <Text style={s.helpCardTitle}>Still need help?</Text>
              <Text style={s.helpCardSub}>
                Our support team is available 24/7. Reach out and we'll get back to you quickly.
              </Text>
              <Pressable
                style={s.helpCardBtn}
                onPress={() => setActiveTab('contact')}
              >
                <Text style={s.helpCardBtnText}>Contact Support</Text>
                <Feather name="arrow-right" size={14} color={colors.primary} />
              </Pressable>
            </View>
          </>
        ) : (
          <>
            {/* Contact cards */}
            {HELP_CATEGORIES.map((cat) => (
              <Pressable
                key={cat.label}
                style={[s.contactCard, shadows.sm]}
                onPress={() => {
                  if (cat.label === 'Call Support') {
                    Linking.openURL('tel:+925111178783');
                  } else if (cat.label === 'Email Us') {
                    Linking.openURL('mailto:support@ustadg.pk');
                  }
                }}
              >
                <View style={s.contactIcon}>
                  <Feather name={cat.icon} size={20} color={colors.accent} />
                </View>
                <View style={s.contactInfo}>
                  <Text style={s.contactLabel}>{cat.label}</Text>
                  <Text style={s.contactDesc}>{cat.description}</Text>
                </View>
                <Feather name="chevron-right" size={16} color={colors.textTertiary} />
              </Pressable>
            ))}

            {/* Support hours */}
            <View style={[s.hoursCard, shadows.sm]}>
              <Feather name="clock" size={16} color={colors.textTertiary} />
              <View style={s.hoursInfo}>
                <Text style={s.hoursTitle}>Support Hours</Text>
                <Text style={s.hoursSub}>
                  Mon–Sat: 9:00 AM – 10:00 PM{'\n'}
                  Sunday: 10:00 AM – 6:00 PM{'\n'}
                  Emergency: 24/7 for active bookings
                </Text>
              </View>
            </View>

            {/* Social links */}
            <View style={s.socialRow}>
              {[
                { icon: 'instagram', label: 'Instagram' },
                { icon: 'twitter', label: 'Twitter' },
                { icon: 'facebook', label: 'Facebook' },
              ].map((social) => (
                <Pressable key={social.label} style={[s.socialBtn, shadows.xs]}>
                  <Feather name={social.icon as any} size={20} color={colors.textSecondary} />
                  <Text style={s.socialLabel}>{social.label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  /* Header */
  headerSafe: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
    paddingBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.ms, flex: 1 },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border,
  },
  headingCol: { flexDirection: 'column', gap: 2 },
  headerBrand: {
    fontSize: 26, fontWeight: '800',
    color: colors.textPrimary, letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: typography.sizes.xs, fontWeight: '600',
    color: colors.textTertiary,
  },
  helpIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
  },

  /* Tabs */
  tabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 17,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: { color: colors.textOnPrimary },

  /* Scroll */
  scroll: { paddingTop: spacing.md, paddingHorizontal: spacing.md },

  /* Role banner */
  roleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    backgroundColor: colors.accentLight,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: colors.accentSoft,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  roleIcon: {
    width: 42, height: 42, borderRadius: 13,
    backgroundColor: 'rgba(255, 194, 26, 0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  roleInfo: { flex: 1 },
  roleLabel: {
    fontSize: typography.sizes.xxs, fontWeight: '700',
    color: colors.accentDeep, letterSpacing: 0.8,
    marginBottom: 2,
  },
  roleSub: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textSecondary, lineHeight: 17,
  },

  /* FAQ Card */
  faqCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },

  /* Help card */
  helpCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: 'center',
  },
  helpCardIcon: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.ms,
  },
  helpCardTitle: {
    fontSize: typography.sizes.lg, fontWeight: '800',
    color: colors.textPrimary, marginBottom: 4,
  },
  helpCardSub: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textSecondary, textAlign: 'center',
    lineHeight: 18, marginBottom: spacing.md,
  },
  helpCardBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.lg, paddingVertical: 12,
    borderRadius: radii.button,
  },
  helpCardBtnText: {
    fontSize: typography.sizes.sm, fontWeight: '700',
    color: colors.primary,
  },

  /* Contact cards */
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.ms,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.ms,
    minHeight: 72,
  },
  contactIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.accentSoft,
    flexShrink: 0,
  },
  contactInfo: { flex: 1 },
  contactLabel: {
    fontSize: typography.sizes.sm, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 2,
  },
  contactDesc: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textSecondary,
  },

  /* Hours card */
  hoursCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.ms,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  hoursInfo: { flex: 1 },
  hoursTitle: {
    fontSize: typography.sizes.sm, fontWeight: '700',
    color: colors.textPrimary, marginBottom: 4,
  },
  hoursSub: {
    fontSize: typography.sizes.xs, fontWeight: '500',
    color: colors.textSecondary, lineHeight: 20,
  },

  /* Social */
  socialRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  socialBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radii.smallCard,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.md,
  },
  socialLabel: {
    fontSize: typography.sizes.xxs, fontWeight: '600',
    color: colors.textSecondary,
  },
});
