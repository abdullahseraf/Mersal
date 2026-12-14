import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, Edge } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors, sizes } from '../../theme';

export interface ScreenContainerProps {
  children: React.ReactNode;
  edges?: Edge[];
  padded?: boolean;
  style?: ViewStyle;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  edges = ['top', 'bottom'],
  padded = true,
  style,
}) => {
  return (
    <SafeAreaView edges={edges} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={[styles.inner, padded && styles.padded, style]}>{children}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.canvas,
  },
  inner: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: sizes.screenPaddingHorizontal,
  },
});
