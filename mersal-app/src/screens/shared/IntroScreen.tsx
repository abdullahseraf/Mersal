import React from 'react';
import { View, ImageBackground, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AnimatedEntrance, MersalButton, MersalText } from '../../components';
import { AuthStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { images } from '../../assets/images';
import { colors, sizes, spacing } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, typeof ROUTES.S1_INTRO>;

/**
 * S1.2 التعريف بالتطبيق — Exact Figma layout
 */
export const IntroScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ImageBackground source={images.cityMapBg} resizeMode="cover" style={styles.mapBg}>
        <LinearGradient
          colors={['rgba(11, 18, 31, 0.2)', 'rgba(11, 18, 31, 0.85)', colors.background.canvas]}
          locations={[0, 0.58, 1]}
          style={styles.gradient}
        />
      </ImageBackground>

      <AnimatedEntrance delay={30} translateY={14} style={[styles.graphicWrap, { paddingTop: insets.top + spacing['2xl'] }]}>
        <Svg width={220} height={220} viewBox="0 0 220 220" fill="none">
          <Path
            d="M42 182 L105 95 L122 104 L168 42 L168 18"
            stroke={colors.action.primary}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={42} cy={182} r={4.5} fill={colors.text.primary} />
          <Circle cx={168} cy={18} r={5} fill={colors.action.primary} />
        </Svg>
      </AnimatedEntrance>

      <View style={styles.copy}>
        <AnimatedEntrance delay={90}>
          <MersalText variant="h1" align="center">
            من أي مكان
          </MersalText>
          <MersalText variant="h1" color={colors.action.primary} align="center">
            إلى أي مكان
          </MersalText>
        </AnimatedEntrance>
        <AnimatedEntrance delay={160}>
          <MersalText
            variant="body"
            color={colors.text.secondary}
            align="center"
            style={styles.subtitle}
          >
            أرسل أغراضك بسهولة، مع مرسال نوصل لك كل ما تحتاجه أينما كنت.
          </MersalText>
        </AnimatedEntrance>
      </View>

      <AnimatedEntrance delay={220} style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="التالي"
          onPress={() => navigation.navigate(ROUTES.S1_PERMISSIONS)}
        />
      </AnimatedEntrance>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.canvas,
  },
  mapBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '62%',
  },
  gradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  graphicWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 290,
  },
  copy: {
    flex: 1,
    paddingHorizontal: sizes.screenPaddingHorizontal,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  subtitle: {
    marginTop: spacing.md,
    maxWidth: 310,
  },
  footer: {
    paddingHorizontal: sizes.screenPaddingHorizontal,
  },
});
