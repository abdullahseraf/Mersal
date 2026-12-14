import React, { useState } from 'react';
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
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

type Props = NativeStackScreenProps<CourierStackParamList, typeof ROUTES.D3_CONFIRM_DELIVERY>;

/**
 * D3.5 تأكيد التسليم (الرمز + النقد) + D3.6 إتمام التوصيل
 */
export const CourierConfirmDeliveryScreen: React.FC<Props> = ({ navigation }) => {
  const [code, setCode] = useState('');
  const [cashCollected, setCashCollected] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [completed, setCompleted] = useState(false);

  const handleConfirm = () => {
    if (code.length !== 6) {
      setError('يرجى إدخال رمز التسليم المكوّن من 6 أرقام');
      return;
    }
    setError(undefined);
    haptics.success();
    setCompleted(true);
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
              تم تسجيل استلام مبلغ 25,000 ل.س نقداً وتأكيد الرمز بنجاح.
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
          <RouteSummary pickup="المزة، فيلات غربية" dropoff="الميدان، الجزماتية" />
        </AnimatedEntrance>

        <AnimatedEntrance delay={70}>
          <CashAndCodeConfirm
            amountSyp={25000}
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
  },
  completedBox: {
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  backHomeBtn: {
    width: '100%',
    marginTop: spacing.md,
  },
});
