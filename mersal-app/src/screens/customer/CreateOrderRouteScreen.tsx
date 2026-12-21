import React, { useEffect } from 'react';
import {
  ScrollView,
  View,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalIcon,
  MersalText,
  ScreenContainer,
  Stepper,
} from '../../components';
import { useApp, useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing, typography } from '../../theme';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C2_ROUTE>;

/**
 * C2.1 المسار (1/3) — Literal Figma layout
 */
export const CreateOrderRouteScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { draft, updateDraft } = useOrders();
  const { user } = useApp();

  // Pre-fill the recipient with the account holder's own details (the common "send it to me" case).
  // Both fields stay fully editable; we only fill when the draft has no recipient yet.
  useEffect(() => {
    if (!user || draft.recipientName || draft.recipientPhone) return;
    const localPhone = user.phone.replace(/^\+963/, '0');
    updateDraft({ recipientName: user.name ?? '', recipientPhone: localPhone });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const canContinue =
    draft.pickupAddress.trim().length >= 3 &&
    draft.dropoffAddress.trim().length >= 3 &&
    draft.recipientName.trim().length >= 2 &&
    draft.recipientPhone.replace(/\D/g, '').length >= 9;

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="طلب جديد" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <AnimatedEntrance delay={20}>
            <Stepper total={3} current={1} label="الخطوة 1 من 3" />
          </AnimatedEntrance>

          {/* Route inputs card */}
          <AnimatedEntrance delay={70}>
            <View style={styles.routeCard}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => navigation.navigate(ROUTES.C2_PICKUP_MAP)}
                style={styles.routeRow}
              >
                <View style={styles.trackCol}>
                  <View style={[styles.dot, { backgroundColor: colors.action.primary }]} />
                  <View style={styles.connector} />
                </View>
                <View style={styles.routeTextWrap}>
                  <MersalText variant="caption" color={colors.text.secondary}>
                    موقع الاستلام
                  </MersalText>
                  <MersalText variant="bodyMedium">{draft.pickupAddress}</MersalText>
                </View>
                <MersalIcon name="chevron-small-left" size={20} color={colors.text.secondary} />
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => navigation.navigate(ROUTES.C2_DROPOFF_MAP)}
                style={styles.routeRow}
              >
                <View style={styles.trackCol}>
                  <View style={[styles.dot, { backgroundColor: colors.action.primary }]} />
                </View>
                <View style={styles.routeTextWrap}>
                  <MersalText variant="caption" color={colors.text.secondary}>
                    موقع التسليم · اضغط للتغيير
                  </MersalText>
                  <MersalText variant="bodyMedium">{draft.dropoffAddress}</MersalText>
                </View>
                <MersalIcon name="chevron-small-left" size={20} color={colors.text.secondary} />
              </TouchableOpacity>
            </View>
          </AnimatedEntrance>

          {/* Recipient Details card (exact compact inline-label boxes from Figma) */}
          <AnimatedEntrance delay={130}>
            <View style={styles.recipientCard}>
              <MersalText variant="h3">بيانات المستلم</MersalText>

              <View style={styles.inlineField}>
                <MersalText variant="caption" color={colors.text.secondary}>
                  اسم المستلم
                </MersalText>
                <TextInput
                  value={draft.recipientName}
                  onChangeText={(recipientName) => updateDraft({ recipientName })}
                  placeholder="سامي العلي"
                  placeholderTextColor={colors.text.secondary}
                  style={styles.inlineInput}
                />
              </View>

              <View style={styles.inlineField}>
                <MersalText variant="caption" color={colors.text.secondary}>
                  رقم جوال المستلم
                </MersalText>
                <TextInput
                  value={draft.recipientPhone}
                  onChangeText={(recipientPhone) => updateDraft({ recipientPhone })}
                  keyboardType="phone-pad"
                  placeholder="0944 123 456"
                  placeholderTextColor={colors.text.secondary}
                  style={styles.inlineInput}
                />
              </View>

              <MersalText variant="caption" color={colors.text.secondary}>
                ستشارك رمز التسليم مع المستلم، ويطلبه المندوب منه لتأكيد الاستلام.
              </MersalText>
            </View>
          </AnimatedEntrance>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <MersalButton
            title="التالي"
            disabled={!canContinue}
            onPress={() => navigation.navigate(ROUTES.C2_ITEM_DETAILS)}
          />
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  routeCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  trackCol: {
    width: 16,
    alignItems: 'center',
    position: 'relative',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
  },
  connector: {
    position: 'absolute',
    top: 16,
    width: 2,
    height: 44,
    backgroundColor: colors.border.default,
  },
  routeTextWrap: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border.subtle,
    marginStart: 28,
  },
  recipientCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  inlineField: {
    backgroundColor: colors.background.base,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    gap: 2,
  },
  inlineInput: {
    color: colors.text.primary,
    ...typography.bodyMedium,
    textAlign: 'right',
    padding: 0,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
