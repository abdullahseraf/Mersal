import React from 'react';
import { Modal, View, Pressable, StyleSheet } from 'react-native';
import { colors, radius, shadows, spacing } from '../../theme';
import { MersalButton, MersalText } from '../common';

export interface MersalDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const MersalDialog: React.FC<MersalDialogProps> = ({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'إلغاء',
  destructive = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.scrim} onPress={onCancel}>
        <Pressable style={[styles.dialog, shadows.overlay]} onPress={() => {}}>
          <MersalText variant="h2">{title}</MersalText>
          <MersalText variant="body" color={colors.text.secondary}>
            {message}
          </MersalText>
          <View style={styles.actions}>
            <MersalButton
              title={cancelLabel}
              variant="outline"
              onPress={onCancel}
              style={styles.btn}
            />
            <MersalButton
              title={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              onPress={onConfirm}
              style={styles.btn}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: colors.overlay.scrim,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  dialog: {
    backgroundColor: colors.background.base,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  btn: {
    flex: 1,
  },
});
