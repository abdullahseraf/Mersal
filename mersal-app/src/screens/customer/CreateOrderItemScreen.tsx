import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  Checkbox,
  ItemTypeTile,
  MersalButton,
  MersalTextarea,
  PackageSize,
  ScreenContainer,
  SectionHeader,
  SizeCard,
  Stepper,
} from '../../components';
import { useOrders } from '../../hooks';
import { MersalIconName } from '../../assets/icons';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { spacing } from '../../theme';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C2_ITEM_DETAILS>;

const ITEM_TYPES: { title: string; icon: MersalIconName }[] = [
  { title: 'مستندات', icon: 'document-clean' },
  { title: 'مشتريات', icon: 'wallet' },
  { title: 'طرد', icon: 'package' },
  { title: 'طعام', icon: 'clock' },
  { title: 'أخرى', icon: 'plus' },
];

const SIZES: { id: PackageSize; title: string; subtitle: string }[] = [
  { id: 'small', title: 'صغير', subtitle: 'مستندات أو أغراض خفيفة حتى 2 كغ' },
  { id: 'medium', title: 'متوسط', subtitle: 'حقيبة أو طرد حتى 10 كغ' },
  { id: 'large', title: 'كبير', subtitle: 'صندوق كبير حتى 25 كغ' },
];

/**
 * C2.3 الغرض (2/3) — Exact Figma layout with live OrderContext
 */
export const CreateOrderItemScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { draft, updateDraft, sizeFaresSyp, fragileFeeSyp } = useOrders();

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="تفاصيل الغرض" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <Stepper total={3} current={2} label="الخطوة 2 من 3" />
        </AnimatedEntrance>

        <AnimatedEntrance delay={60} style={styles.section}>
          <SectionHeader title="ما نوع الغرض؟" />
          <View style={styles.grid}>
            {ITEM_TYPES.map((t) => (
              <View key={t.title} style={styles.gridCell}>
                <ItemTypeTile
                  title={t.title}
                  icon={t.icon}
                  selected={draft.itemType === t.title}
                  onPress={() => updateDraft({ itemType: t.title })}
                />
              </View>
            ))}
          </View>
        </AnimatedEntrance>

        <AnimatedEntrance delay={110} style={styles.section}>
          <SectionHeader title="ما حجم الغرض؟" />
          <View style={styles.sizeList}>
            {SIZES.map((s) => (
              <SizeCard
                key={s.id}
                size={s.id}
                title={s.title}
                subtitle={s.subtitle}
                priceLabel={`${sizeFaresSyp[s.id].toLocaleString('en-US')} ل.س`}
                selected={draft.itemSize === s.id}
                onPress={() => updateDraft({ itemSize: s.id })}
              />
            ))}
          </View>
        </AnimatedEntrance>

        <AnimatedEntrance delay={160} style={styles.section}>
          <MersalTextarea
            label="وصف الغرض (اختياري)"
            placeholder="أضف أي تفاصيل تساعد المندوب..."
            value={draft.notes}
            onChangeText={(notes) => updateDraft({ notes })}
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={200} style={styles.section}>
          <Checkbox
            checked={draft.fragile}
            onChange={(fragile) => updateDraft({ fragile })}
            label={`قابل للكسر — يتطلب عناية خاصة (+${fragileFeeSyp.toLocaleString('en-US')} ل.س)`}
          />
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="التالي"
          onPress={() => navigation.navigate(ROUTES.C2_PRICE_CONFIRM)}
        />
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
  section: {
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  gridCell: {
    width: '31.5%',
  },
  sizeList: {
    gap: spacing.sm,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
