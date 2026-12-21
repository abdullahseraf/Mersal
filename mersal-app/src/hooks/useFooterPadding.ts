import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../theme';

/** One bottom padding for every screen's bottom button (same as the "under review" screen). */
export function useFooterPadding(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, spacing.lg);
}
