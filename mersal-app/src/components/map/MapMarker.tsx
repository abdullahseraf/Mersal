import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius } from '../../theme';
import { MersalIconName } from '../../assets/icons';
import { MersalIcon } from '../common';

export type MapMarkerType = 'courier' | 'pickup' | 'dropoff' | 'me';

const MARKER_META: Record<MapMarkerType, { icon: MersalIconName; bg: string; fg: string }> = {
  courier: { icon: 'navigation', bg: colors.action.primary, fg: colors.text.onAction },
  pickup: { icon: 'location-1', bg: colors.status.success, fg: colors.text.primary },
  dropoff: { icon: 'location-1', bg: colors.status.info, fg: colors.text.primary },
  me: { icon: 'user-1', bg: colors.background.surface, fg: colors.action.primary },
};

export interface MapMarkerProps {
  type: MapMarkerType;
}

export const MapMarker: React.FC<MapMarkerProps> = ({ type }) => {
  const meta = MARKER_META[type];

  return (
    <View style={[styles.pin, { backgroundColor: meta.bg }]}>
      <MersalIcon name={meta.icon} size={18} color={meta.fg} />
    </View>
  );
};

const styles = StyleSheet.create({
  pin: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background.canvas,
  },
});
