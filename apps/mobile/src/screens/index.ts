/**
 * apps/mobile/src/screens/index.ts
 *
 * Barrel export for all screen components.
 * Route files in app/ import from here.
 */

// Auth screens
export { default as LoginScreen } from './LoginScreen';
export { default as SignupScreen } from './SignupScreen';
export { default as RoleSelectionScreen } from './RoleSelectionScreen';
export { default as ProfileSetupScreen } from './ProfileSetupScreen';
export { default as OtpVerificationScreen } from './OtpVerificationScreen';

// Tab screens
export { default as HomeScreen } from './HomeScreen';
export { default as BookingsScreen } from './BookingsScreen';
export { default as RequestSummaryScreen } from './RequestSummaryScreen';
export { default as AIChatScreen } from './AIChatScreen';
export { default as ProfileScreen } from './ProfileScreen';

// Modal screens
export { default as ProviderMatchingScreen } from './ProviderMatchingScreen';
export { default as ProviderDetailScreen } from './ProviderDetailScreen';
export { default as BookingConfirmationScreen } from './BookingConfirmationScreen';
export { default as BookingDetailScreen } from './BookingDetailScreen';
export { default as AgentTraceScreen } from './AgentTraceScreen';
export { default as VoiceAgentScreen } from './VoiceAgentScreen';
export { default as ProviderPortalScreen } from './ProviderPortalScreen';

// Profile sub-screens
export { default as PersonalInfoScreen } from './PersonalInfoScreen';
export { default as SavedLocationsScreen } from './SavedLocationsScreen';
export { default as LanguageScreen } from './LanguageScreen';
export { default as PrivacySecurityScreen } from './PrivacySecurityScreen';
export { default as HelpSupportScreen } from './HelpSupportScreen';

// Provider screens
export { default as ProviderDashboardScreen } from './ProviderDashboardScreen';
export { default as ProviderJobsScreen } from './ProviderJobsScreen';
export { default as ProviderMessagesScreen } from './ProviderMessagesScreen';
export { default as ProviderProfileScreen } from './ProviderProfileScreen';

// Real-time Chat
export { default as ChatDetailScreen } from './ChatDetailScreen';
export { default as CustomerMessagesScreen } from './CustomerMessagesScreen';

// Admin screens
export { default as AdminDashboardScreen } from './AdminDashboardScreen';
