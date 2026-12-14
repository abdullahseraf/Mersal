import React from 'react';
import { View, ImageBackground, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { images } from '../../assets/images';
import { colors, radius, sizes, spacing } from '../../theme';
import { MersalIcon, MersalLogo } from '../common';

export interface AuthBrandHeaderProps {
  showBack?: boolean;
  onBackPress?: () => void;
  showSignatureBar?: boolean;
}

/**
 * Exact Figma S2 top header:
 * City road map background with vertical fade into #0B121F, centered MersalLogo,
 * clean top-start back arrow, and 48x3 Electric Lime brand signature bar.
 */
export const AuthBrandHeader: React.FC<AuthBrandHeaderProps> = ({
  showBack = true,
  onBackPress,
  showSignatureBar = true,
}) => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <View style={styles.container}>
      <ImageBackground source={images.cityMapBg} resizeMode="cover" style={styles.mapBg}>
        <LinearGradient
          colors={['rgba(11, 18, 31, 0.25)', 'rgba(11, 18, 31, 0.78)', colors.background.canvas]}
          locations={[0, 0.55, 1]}
          style={styles.gradient}
        />
      </ImageBackground>

      {showBack && (
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.75}
          style={[styles.backBtn, { top: Math.max(insets.top, spacing.md) }]}
          accessibilityLabel="رجوع"
        >
          <MersalIcon name="arrow-small-right" size={24} color={colors.text.primary} />
        </TouchableOpacity>
      )}

      <View style={[styles.logoWrap, { paddingTop: insets.top + spacing.xl }]}>
        <MersalLogo width={120} height={144} />
      </View>

      {showSignatureBar && <View style={styles.signatureBar} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 280,
    width: '100%',
    position: 'relative',
    justifyContent: 'center',
  },
  mapBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  gradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  backBtn: {
    position: 'absolute',
    start: spacing.lg,
    width: sizes.touchMin,
    height: sizes.touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  signatureBar: {
    position: 'absolute',
    bottom: spacing.sm,
    start: sizes.screenPaddingHorizontal,
    width: 48,
    height: 3,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
  },
});
