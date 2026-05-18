/**
 * components/ui — Base UI components barrel export.
 * These are generic, reusable building blocks with no business logic.
 */

export { default as AppScreen } from './AppScreen';
export { default as AppHeader } from './AppHeader';
export { default as PrimaryButton } from './PrimaryButton';
export { default as SecondaryButton } from './SecondaryButton';
export { default as IconButton } from './IconButton';
export { default as TextInputCard } from './TextInputCard';
export { default as SectionHeader } from './SectionHeader';
export { default as MetricPill } from './MetricPill';
export { default as LoadingState } from './LoadingState';
export { default as ErrorState } from './ErrorState';
export { default as EmptyState } from './EmptyState';
export { default as LogoImage } from './LogoImage';
export type { LogoVariant } from './LogoImage';

// ─── Themed components (Layer 3 design system) ──────────────────────
export {
  Screen,
  ScreenScroll,
  Surface,
  Heading,
  Body,
  ThemeButton,
  ThemeInput,
  Chip,
  StatusBadge,
  Section,
  Divider,
  ErrorBox,
} from './themed';
