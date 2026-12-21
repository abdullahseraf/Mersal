import React, { forwardRef, useImperativeHandle } from 'react';
import { View, Text } from 'react-native';

const MapView = forwardRef(({ style, children }: any, ref) => {
  useImperativeHandle(ref, () => ({
    animateToRegion() {},
    animateCamera() {},
    fitToCoordinates() {},
  }));
  return (
    <View style={[{ alignItems: 'center', justifyContent: 'center', backgroundColor: '#eee' }, style]}>
      <Text>Map is not available on web</Text>
      {children}
    </View>
  );
});

export default MapView;
export const Marker = (_: any) => null;
export const Polyline = (_: any) => null;
