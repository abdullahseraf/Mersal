import React from 'react';
import { TouchableOpacity, Image, ActivityIndicator, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText } from '../common';

export type PhotoSlotState = 'empty' | 'loading' | 'filled' | 'error';

export interface PhotoSlotProps {
  state?: PhotoSlotState;
  uri?: string;
  label?: string;
  onPress?: () => void;
}

export const PhotoSlot: React.FC<PhotoSlotProps> = ({
  state = 'empty',
  uri,
  label = 'إضافة صورة',
  onPress,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[styles.slot, state === 'error' && styles.error]}
    >
      {state === 'loading' ? (
        <ActivityIndicator color={colors.action.primary} />
      ) : state === 'filled' && uri ? (
        <Image source={{ uri }} style={styles.image} />
      ) : (
        <View style={styles.inner}>
          <MersalIcon
            name={state === 'error' ? 'warning-circle' : 'camera'}
            size={28}
            color={state === 'error' ? colors.status.error : colors.action.primary}
          />
          <MersalText
            variant="caption"
            color={state === 'error' ? colors.status.error : colors.text.secondary}
            align="center"
          >
            {label}
          </MersalText>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  slot: {
    height: 112,
    borderRadius: radius.lg,
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  error: {
    borderColor: colors.status.error,
  },
  inner: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
