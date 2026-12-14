import React from 'react';
import { Modal, View, Pressable, StyleSheet } from 'react-native';
import { colors, radius, shadows, spacing } from '../../theme';
import { MersalButton, MersalText } from '../common';

export interface BottomSheetProps {
  visible: boolean;
  title: string;
  description?: string;
  primaryLabel: string;
  onPrimaryPress: () => void;
  secondaryLabel?: string;
  onSecondaryPress?: () => void;
  onClose?: () => void;
  children?: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  title,
  description,
  primaryLabel,
  onPrimaryPress,
  secondaryLabel,
  onSecondaryPress,
  onClose,
  children,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={[styles.sheet, shadows.overlay]} onPress={() => {}}>
          <View style={styles.handle} />
          <MersalText variant="h2">{title}</MersalText>
          {description && (
            <MersalText variant="body" color={colors.text.secondary}>
              {description}
            </MersalText>
          )}
          {children}
          <View style={styles.actions}>
            {secondaryLabel && onSecondaryPress && (
              <MersalButton
                title={secondaryLabel}
                variant="outline"
                onPress={onSecondaryPress}
                style={styles.flexBtn}
              />
            )}
            <MersalButton
              title={primaryLabel}
              onPress={onPrimaryPress}
              style={styles.flexBtn}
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
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background.base,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderTopWidth: 1,
    borderColor: colors.border.subtle,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border.default,
    alignSelf: 'center',
    marginBottom: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  flexBtn: {
    flex: 1,
  },
});
