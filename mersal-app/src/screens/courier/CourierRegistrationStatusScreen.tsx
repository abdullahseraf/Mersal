import React, { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalText,
  RegistrationStatusCard,
  ScreenContainer,
} from '../../components';
import { mersalApi } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { useApp, useFooterPadding } from '../../hooks';
import { colors, radius, spacing } from '../../theme';

/**
 * D1.6 التسجيل قيد المراجعة & D1.7 التسجيل مرفوض & تم الاعتماد
 */
export const CourierRegistrationStatusScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const route = useRoute();
  const footerPadding = useFooterPadding();
  const { signIn } = useApp();
  const [status, setStatus] = useState<'underReview' | 'rejected' | 'approved'>(
    route.name === ROUTES.D1_REJECTED ? 'rejected' : 'underReview'
  );
  const [rejectionReason, setRejectionReason] = useState<string | undefined>();

  useFocusEffect(
    useCallback(() => {
      mersalApi.courier
        .status()
        .then((res) => {
          setStatus(res.registrationStatus);
          setRejectionReason(res.rejectionReason);
        })
        .catch(() => {});
    }, [])
  );

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="حالة التسجيل" />

      <View style={styles.center}>
        <AnimatedEntrance delay={30}>
          {status === 'approved' ? (
            <View style={styles.approvedCard}>
              <MersalText variant="h2" color={colors.action.primary} align="center">
                تم اعتماد حسابك كمندوب
              </MersalText>
              <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
                يمكنك الآن التبديل إلى وضع المندوب والبدء باستقبال طلبات التوصيل.
              </MersalText>
              <MersalButton
                title="الانتقال إلى وضع المندوب"
                onPress={async () => {
                  try {
                    const { user } = await mersalApi.users.me();
                    const { loadToken } = await import('../../services/session');
                    const token = await loadToken();
                    if (token) {
                      await signIn(token, user);
                    }
                  } catch {
                    navigation.popToTop();
                  }
                }}
              />
            </View>
          ) : (
            <RegistrationStatusCard
              state={status === 'rejected' ? 'rejected' : 'underReview'}
              reason={rejectionReason}
              onActionPress={() => navigation.replace(ROUTES.D1_PERSONAL_INFO)}
            />
          )}
        </AnimatedEntrance>
      </View>

      <View style={[styles.footer, { paddingBottom: footerPadding }]}>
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
  approvedCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  footer: {
    paddingTop: 8,
  },
});
