import React, { useEffect, useRef } from 'react';
import { Animated, ImageBackground, StyleSheet, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MersalText, MersalLogo } from '../../components';
import { AuthStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { images } from '../../assets/images';
import { colors, spacing } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, typeof ROUTES.S1_SPLASH>;

/**
 * S1.1 البداية (Splash) — Exact Figma layout with shrink-out transition
 */
export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  const goNext = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.72,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 420,
        useNativeDriver: true,
      }),
    ]).start(() => {
      AsyncStorage.getItem('mersal.onboardingSeen')
        .then((seen) => {
          navigation.replace(seen === '1' ? ROUTES.S2_PHONE_LOGIN : ROUTES.S1_INTRO);
        })
        .catch(() => {
          navigation.replace(ROUTES.S1_INTRO);
        });
    });
  };

  useEffect(() => {
    const timer = setTimeout(goNext, 950);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <TouchableOpacity activeOpacity={1} onPress={goNext} style={styles.container}>
      <StatusBar style="light" />
      <ImageBackground source={images.cityMapBg} resizeMode="cover" style={styles.mapBg}>
        <LinearGradient
          colors={['rgba(11, 18, 31, 0.2)', 'rgba(11, 18, 31, 0.85)', colors.background.canvas]}
          locations={[0, 0.55, 1]}
          style={styles.gradient}
        />
      </ImageBackground>

      <View style={styles.center}>
        <Animated.View style={{ transform: [{ scale: scaleAnim }], opacity: opacityAnim }}>
          <MersalLogo width={132} height={158} />
        </Animated.View>
      </View>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalText variant="caption" color={colors.text.secondary} align="center">
          v1.0.0
        </MersalText>
      </View>
    </TouchableOpacity>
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
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
  },
});
