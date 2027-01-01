import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { AnimatedEntrance, ScreenContainer, MersalButton, MersalIcon, MersalText } from '../../components';
import { AuthStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, spacing } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, typeof ROUTES.S1_PERMISSIONS>;

/**
 * S1.3 شرح الصلاحيات (الموقع والإشعارات) — Wired to expo-notifications & expo-location
 */
export const PermissionsScreen: React.FC<Props> = ({ navigation }) => {
  const [step, setStep] = useState<'location' | 'notifications'>('notifications');
  const [requesting, setRequesting] = useState(false);

  const advance = () => {
    if (step === 'notifications') {
      setStep('location');
    } else {
      AsyncStorage.setItem('mersal.onboardingSeen', '1').catch(() => {});
      navigation.replace(ROUTES.S2_PHONE_LOGIN);
    }
  };

  const handleAllow = async () => {
    if (requesting) return;
    setRequesting(true);
    try {
      if (Platform.OS !== 'web') {
        if (step === 'notifications') {
          await Notifications.requestPermissionsAsync();
        } else {
          await Location.requestForegroundPermissionsAsync();
        }
      }
    } catch {
      // Proceed even if permission prompt is unavailable or dismissed
    } finally {
      setRequesting(false);
      advance();
    }
  };

  const isNotifications = step === 'notifications';

  return (
    <ScreenContainer>
      <View key={step} style={styles.center}>
        <AnimatedEntrance delay={20}>
          <MersalIcon
            name={isNotifications ? 'bell' : 'location-1'}
            size={40}
            color={colors.text.secondary}
          />
        </AnimatedEntrance>
        <AnimatedEntrance delay={80}>
          <MersalText variant="h2" align="center" style={styles.title}>
            {isNotifications ? 'تابع طلبك أولاً بأول' : 'تحديد موقعك بدقة'}
          </MersalText>
        </AnimatedEntrance>
        <AnimatedEntrance delay={140}>
          <MersalText variant="bodyMedium" color={colors.text.secondary} align="center" style={styles.desc}>
            {isNotifications
              ? 'نرسل لك تحديثات الطلب وموعد وصول المندوب.'
              : 'نحتاج إلى موقعك لتحديد نقطة الاستلام وإيجاد أقرب مندوب متاح.'}
          </MersalText>
        </AnimatedEntrance>

        <AnimatedEntrance delay={200} style={styles.actions}>
          <MersalButton
            title={requesting ? 'جاري الطلب...' : 'السماح'}
            loading={requesting}
            onPress={handleAllow}
          />
          <TouchableOpacity onPress={advance} activeOpacity={0.75} style={styles.laterBtn}>
            <MersalText variant="buttonSmall" color={colors.action.primary} align="center">
              لاحقاً
            </MersalText>
          </TouchableOpacity>
        </AnimatedEntrance>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
  title: {
    marginTop: spacing.sm,
  },
  desc: {
    maxWidth: 290,
  },
  actions: {
    width: '100%',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  laterBtn: {
    paddingVertical: spacing.sm,
  },
});
