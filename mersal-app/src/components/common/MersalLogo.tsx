import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';
import { images } from '../../assets/images';

export interface MersalLogoProps {
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
}

export const MersalLogo: React.FC<MersalLogoProps> = ({
  width = 132,
  height = 158,
  style,
}) => {
  return (
    <Image
      source={images.mersalLogo}
      resizeMode="contain"
      style={[{ width, height }, style]}
    />
  );
};
