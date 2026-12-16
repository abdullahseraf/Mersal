import React, { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  RegistrationStatusCard,
  ScreenContainer,
} from '../../components';
import { mersalApi } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { spacing } from '../../theme';

/**
 * D1.6 التسجيل قيد المراجعة & D1.7 التسجيل مرفوض
 */
export const CourierRegistrationStatusScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const route = useRoute();
  const [status, setStatus] = useState<'underReview' | 'rejected' | 'approved'>(
    route.name === ROUTES.D1_REJECTED ? 'rejected' : 'underReview'
  );

  useFocusEffect(
    useCallback(() => {
      mersalApi.courier
        .status()
        .then((res) => setStatus(res.registrationStatus))
        .catch(() => {});
    }, [])
  );

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="حالة التسجيل" />

      <View style={styles.center}>
        <AnimatedEntrance delay={30}>
          <RegistrationStatusCard
            state={status === 'rejected' ? 'rejected' : 'underReview'}
            onActionPress={() => navigation.replace(ROUTES.D1_PERSONAL_INFO)}
          />
        </AnimatedEntrance>
      </View>

      <View style={styles.footer}>
        <MersalButton
          title="العودة للرئيسية"
          variant="outline"
          onPress={() => navigation.popToTop()}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  footer: {
    paddingBottom: spacing.lg,
  },
});
