import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { iconPaths, MersalIconName } from '../../assets/icons';
import { colors, sizes } from '../../theme';

export interface MersalIconProps {
  name: MersalIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/**
 * Renders any of the 43 curved vector icons extracted from the Mersal Figma library.
 */
export const MersalIcon: React.FC<MersalIconProps> = ({
  name,
  size = sizes.iconMd,
  color = colors.text.primary,
  strokeWidth = 1.5,
}) => {
  const pathData = iconPaths[name];

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={pathData}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
