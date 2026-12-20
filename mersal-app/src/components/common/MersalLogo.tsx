import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';
import { images } from '../../assets/images';

export interface MersalLogoProps {
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
}

export const MersalLogo: React.FC<MersalLogoProps> = ({
  width = 100,
  height = 100,
  style,
}) => (
  <Image
    source={images.mersalLogo}
    style={[{ width, height }, style]}
    resizeMode="contain"
  />
);