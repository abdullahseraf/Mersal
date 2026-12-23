import React, { forwardRef, useImperativeHandle } from 'react';
import { View, Text } from 'react-native';

const MapView = forwardRef(({ style, children }: any, ref) => {
  useImperativeHandle(ref, () => ({
    animateToRegion() {},
    animateCamera() {},
    fitToCoordinates() {},
  }));
  return (
    <View
      style={[
        {
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#101828',
        },
        style,
      ]}
    >
      <Text style={{ color: '#98A2B3', fontSize: 13 }}>الخريطة غير متاحة على نسخة الويب</Text>
      {children}
    </View>
  );
});

export default MapView;
export const Marker = (_: any) => null;
export const Polyline = (_: any) => null;
export const Circle = (_: any) => null;
