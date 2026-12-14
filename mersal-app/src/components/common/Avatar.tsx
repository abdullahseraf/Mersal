import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { colors, radius } from '../../theme';
import { MersalText } from './MersalText';

export type AvatarSize = 'S' | 'M' | 'L';

const SIZE_MAP: Record<AvatarSize, number> = {
  S: 36,
  M: 48,
  L: 64,
};

export interface AvatarProps {
  name?: string;
  uri?: string;
  size?: AvatarSize;
}

export const Avatar: React.FC<AvatarProps> = ({ name = 'م', uri, size = 'M' }) => {
  const dim = SIZE_MAP[size];
  const initial = name.trim().charAt(0) || 'م';

  return (
    <View style={[styles.container, { width: dim, height: dim, borderRadius: radius.full }]}>
      {uri ? (
        <Image source={{ uri }} style={{ width: dim, height: dim, borderRadius: radius.full }} />
      ) : (
        <MersalText variant={size === 'L' ? 'h2' : 'h3'} color={colors.action.primary} align="center">
          {initial}
        </MersalText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background.surface,
    borderWidth: 1.5,
    borderColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
