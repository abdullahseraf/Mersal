import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, shadows, spacing } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { MersalIcon, MersalText } from '../common';

export type ToastType = 'success' | 'error' | 'info';

const TOAST_META: Record<ToastType, { icon: MersalIconName; color: string }> = {
  success: { icon: 'check-circle', color: colors.status.success },
  error: { icon: 'warning-circle', color: colors.status.error },
  info: { icon: 'info', color: colors.status.info },
};

export interface ToastProps {
  message: string;
  type?: ToastType;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'info' }) => {
  const meta = TOAST_META[type];

  return (
    <View style={[styles.toast, { borderColor: meta.color }, shadows.overlay]}>
      <MersalIcon name={meta.icon} size={20} color={meta.color} />
      <MersalText variant="bodyMedium" style={styles.text}>
        {message}
      </MersalText>
    </View>
  );
};

const styles = StyleSheet.create({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
  },
  text: {
    flex: 1,
  },
});
