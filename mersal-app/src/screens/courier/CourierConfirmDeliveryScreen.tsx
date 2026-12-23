import React, { useEffect, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  CashAndCodeConfirm,
  MersalButton,
  MersalIcon,
  MersalText,
  RouteSummary,
  ScreenContainer,
} from '../../components';
import { errorMessage, mersalApi, ServerOrder } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

type Props = NativeStackScreenProps<CourierStackParamList, typeof ROUTES.D3_CONFIRM_DELIVERY>;

/**
 * D3.5 تأكيد التسليم (الرمز + النقد) + D3.6 إتمام التوصيل
 */
export const CourierConfirmDeliveryScreen: React.FC<Props> = ({ navigation, route }) => {
  const { orderId } = route.params;
  const [order, setOrder] = useState<ServerOrder | null>(null);
  const [code, setCode] = useState('');
  const [cashCollected, setCashCollected] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    mersalApi.orders
      .get(orderId)
      .then((res) => setOrder(res.order))
      .catch(() => {});
  }, [orderId]);

  const amountSyp = order?.totalPriceSyp ?? 0;
  const payerNote =
    order?.payer === 'sender'
      ? 'الأجرة على المرسل — تأكد من استلامها من المرسل قبل التسليم'
      : 'الأجرة على المستلم — تُحصّل نقداً عند التسليم';

  const handleConfirm = async () => {
    if (code.length !== 6) {
      setError('يرجى إدخال رمز التسليم المكوّن من 6 أرقام');
      return;
    }
    if (!cashCollected) {
      setError('يرجى تأكيد تحصيل المبلغ نقداً');
      return;
    }
    setError(undefined);
    setSubmitting(true);
    try {
      await mersalApi.courier.confirmDelivery(orderId, code);
      haptics.success();
      setCompleted(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (completed) {
    return (
      <ScreenContainer>
        <View style={styles.completedCenter}>
          <AnimatedEntrance delay={20} style={styles.completedBox}>
            <View style={styles.checkCircle}>
              <MersalIcon name="check" size={32} color={colors.text.onAction} />
            </View>
            <MersalText variant="h1" align="center">
              تم إتمام التوصيل
            </MersalText>
            <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
              تم تسجيل استلام مبلغ {amountSyp.toLocaleString('en-US')} ل.س نقداً وتأكيد الرمز بنجاح.
            </MersalText>
            <MersalButton
              title="العودة للرئيسية"
              onPress={() => navigation.popToTop()}
              style={styles.backHomeBtn}
            />
          </AnimatedEntrance>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="تأكيد التسليم" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <RouteSummary
            pickup={order?.pickupAddress ?? 'جاري التحميل...'}
            dropoff={order?.dropoffAddress ?? 'جاري التحميل...'}
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={70}>
          {order && (
            <MersalText variant="caption" color={colors.text.secondary} align="center" style={{ marginBottom: spacing.sm }}>
              {payerNote}
            </MersalText>
          )}
          <CashAndCodeConfirm
            amountSyp={amountSyp}
            code={code}
            onChangeCode={(val) => {
              setCode(val);
              if (error) setError(undefined);
            }}
            cashCollected={cashCollected}
            onToggleCash={setCashCollected}
            error={error}
            onConfirm={handleConfirm}
          />
        </AnimatedEntrance>

        {submitting ? (
          <MersalText variant="caption" color={colors.text.secondary} align="center">
            جاري تأكيد التسليم...
          </MersalText>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  completedCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  completedBox: {
    width: '100%',
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  checkCircle: {
    width: 68,
    height: 68,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backHomeBtn: {
    width: '100%',
    marginTop: spacing.sm,
  },
});
