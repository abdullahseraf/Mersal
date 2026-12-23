import React, { useState } from 'react';
import { Alert, ScrollView, View, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalDialog,
  MersalIcon,
  MersalTextarea,
  MersalText,
  Radio,
  ScreenContainer,
  StatusBadge,
} from '../../components';
import { useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { errorMessage } from '../../services/api';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C3_CANCEL_ORDER>;

const CANCEL_REASONS = [
  'تأخر المندوب عن الموعد',
  'أدخلت عنواناً خاطئاً',
  'لم أعد بحاجة للتوصيل',
  'سبب آخر',
];

/**
 * C3.4 إلغاء الطلب · مهلة 5 دقائق
 */
export const CancelOrderScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const { cancelOrder } = useOrders();
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [notes, setNotes] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="إلغاء الطلب" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <View style={styles.graceCard}>
            <View style={styles.graceTop}>
              <MersalIcon name="clock" size={20} color={colors.status.warning} />
              <StatusBadge label="الإلغاء متاح قبل استلام الغرض" tone="warning" />
            </View>
            <MersalText variant="bodyMedium" color={colors.text.secondary}>
              يمكنك إلغاء الطلب طالما لم يستلم المندوب الغرض بعد.
            </MersalText>
          </View>
        </AnimatedEntrance>

        <AnimatedEntrance delay={80}>
          <View style={styles.reasonsCard}>
            <MersalText variant="h3">سبب الإلغاء</MersalText>
            {CANCEL_REASONS.map((r) => (
              <Radio
                key={r}
                label={r}
                selected={reason === r}
                onPress={() => setReason(r)}
              />
            ))}
          </View>
        </AnimatedEntrance>

        {reason === 'سبب آخر' && (
          <AnimatedEntrance delay={120}>
            <MersalTextarea
              label="تفاصيل إضافية"
              placeholder="اكتب سبب الإلغاء..."
              value={notes}
              onChangeText={setNotes}
            />
          </AnimatedEntrance>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="تأكيد إلغاء الطلب"
          variant="danger"
          loading={cancelling}
          disabled={cancelling}
          onPress={() => setConfirmOpen(true)}
        />
      </View>

      <MersalDialog
        visible={confirmOpen}
        title="هل أنت متأكد من إلغاء الطلب؟"
        message="سيتم إيقاف تتبع المندوب وإلغاء الطلب نهائياً."
        confirmLabel="نعم، إلغاء الطلب"
        destructive
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setConfirmOpen(false);
          setCancelling(true);
          try {
            const text = notes.trim() ? `${reason}: ${notes.trim()}` : reason;
            await cancelOrder(orderId, text.slice(0, 200));
            haptics.success();
            navigation.popToTop();
          } catch (err) {
            Alert.alert('تعذّر إلغاء الطلب', errorMessage(err));
          } finally {
            setCancelling(false);
          }
        }}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  graceCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  graceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  reasonsCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
