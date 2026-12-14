import React from 'react';
import { View, ImageBackground, StyleSheet, ViewStyle } from 'react-native';
import { images } from '../../assets/images';
import { colors, radius } from '../../theme';

export interface MapContainerProps {
  height?: number;
  style?: ViewStyle;
  children?: React.ReactNode;
}

/**
 * Styled map container using the Figma city road map asset (`cityMapBg`).
 * Replace or wrap with `react-native-maps` MapView when integrating live GPS.
 */
export const MapContainer: React.FC<MapContainerProps> = ({
  height = 240,
  style,
  children,
}) => {
  return (
    <View style={[styles.container, { height }, style]}>
      <ImageBackground source={images.cityMapBg} resizeMode="cover" style={styles.bg}>
        <View style={styles.overlay}>{children}</View>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.background.base,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  bg: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 18, 31, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
