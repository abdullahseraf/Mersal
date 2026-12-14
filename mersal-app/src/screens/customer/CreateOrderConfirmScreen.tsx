import React, { useState } from 'react';
import { Alert, ScrollView, View, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalText,
  PriceSummaryCard,
  RouteSummary,
  ScreenContainer,
  Stepper,
} from '../../components';
import { useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { errorMessage } from '../../services/api';
import { colors, radius, spacing } from '../../theme';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C2_PRICE_CONFIRM>;

const SIZE_LABELS = {
  small: 'صغير',
  medium: 'متوسط',
  large: 'كبير',
} as const;

/**
 * C2.4 السعر والتأكيد (3/3) — Live OrderContext
 */
export const CreateOrderConfirmScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { draft, updateDraft, computePrice, createOrderFromDraft } = useOrders();
  const { baseFare, fragileFee } = computePrice();

  const payerLabel =
    draft.payer === 'sender' ? 'يدفع المرسل عند الاستلام' : 'يدفع المستلم عند التسليم';

  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      const order = await createOrderFromDraft();
      navigation.replace(ROUTES.C3_SEARCHING_COURIER, { orderId: order.id });
    } catch (err) {
      Alert.alert('تعذّر إنشاء الطلب', errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="السعر والتأكيد" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <Stepper total={3} current={3} label="الخطوة 3 من 3" />
        </AnimatedEntrance>

        <AnimatedEntrance delay={60}>
          <RouteSummary pickup={draft.pickupAddress} dropoff={draft.dropoffAddress} />
        </AnimatedEntrance>

        <AnimatedEntrance delay={110}>
          <View style={styles.summaryCard}>
            <MersalText variant="h3">ملخص الطلب</MersalText>
            <View style={styles.row}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                نوع الغرض
              </MersalText>
              <MersalText variant="bodyMedium">{draft.itemType}</MersalText>
            </View>
            <View style={styles.row}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                الحجم
              </MersalText>
              <MersalText variant="bodyMedium">{SIZE_LABELS[draft.itemSize]}</MersalText>
            </View>
            <View style={styles.row}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                المستلم
              </MersalText>
              <MersalText variant="bodyMedium">{draft.recipientName}</MersalText>
            </View>
            <View style={styles.row}>
              <MersalText variant="bodyMedium" color={colors.text.secondary}>
                من يدفع
              </MersalText>
              <MersalText variant="bodyMedium" color={colors.action.primary}>
                {draft.payer === 'sender' ? 'المرسل' : 'المستلم'}
              </MersalText>
            </View>
          </View>
        </AnimatedEntrance>

        <AnimatedEntrance delay={150}>
          <PriceSummaryCard
            baseFare={baseFare}
            fragileFee={fragileFee}
            paymentMethodLabel={payerLabel}
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={190}>
          <View style={styles.payerWrap}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => updateDraft({ payer: 'sender' })}
              style={[styles.payerBtn, draft.payer === 'sender' && styles.payerActive]}
            >
              <MersalText
                variant="caption"
                color={draft.payer === 'sender' ? colors.text.onAction : colors.text.secondary}
                align="center"
              >
                يدفع المرسل عند الاستلام
              </MersalText>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => updateDraft({ payer: 'recipient' })}
              style={[styles.payerBtn, draft.payer === 'recipient' && styles.payerActive]}
            >
              <MersalText
                variant="caption"
                color={draft.payer === 'recipient' ? colors.text.onAction : colors.text.secondary}
                align="center"
              >
                يدفع المستلم عند التسليم
              </MersalText>
            </TouchableOpacity>
          </View>
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton title="تأكيد الطلب" onPress={handleConfirm} loading={submitting} />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  summaryCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  payerWrap: {
    flexDirection: 'row',
    backgroundColor: colors.background.surface,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  payerBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payerActive: {
    backgroundColor: colors.action.primary,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
