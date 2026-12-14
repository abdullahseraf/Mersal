import React, { useState } from 'react';
import { RefreshControl, ScrollView, View, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MersalButton,
  MersalIcon,
  MersalText,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C4_SAVED_ADDRESSES>;

/**
 * C4.2 العناوين المحفوظة — Literal Figma layout
 */
export const SavedAddressesScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { savedAddresses, refresh } = useOrders();
  const [refreshing, setRefreshing] = useState(false);

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="العناوين المحفوظة" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.action.primary}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
          />
        }
      >
        <AnimatedEntrance delay={20}>
          <SectionHeader title={`${savedAddresses.length} عناوين`} />
        </AnimatedEntrance>

        {savedAddresses.length === 0 && (
          <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
            لا توجد عناوين محفوظة بعد. أضف عنوانك الأول لتسريع طلباتك.
          </MersalText>
        )}

        {savedAddresses.map((addr, idx) => (
          <AnimatedEntrance key={addr.id} delay={50 + idx * 40}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                navigation.navigate(ROUTES.C4_ADD_EDIT_ADDRESS, { addressId: addr.id })
              }
              style={styles.card}
            >
              <View style={styles.iconCircle}>
                <MersalIcon name="location-1" size={20} color={colors.action.primary} />
              </View>
              <View style={styles.info}>
                <MersalText variant="h3">{addr.label}</MersalText>
                <MersalText variant="bodyMedium" color={colors.text.secondary} numberOfLines={2}>
                  {addr.details}
                </MersalText>
              </View>
              <MersalIcon name="edit-1" size={18} color={colors.text.secondary} />
            </TouchableOpacity>
          </AnimatedEntrance>
        ))}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="إضافة عنوان جديد"
          onPress={() => navigation.navigate(ROUTES.C4_ADD_EDIT_ADDRESS, {})}
        />
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: 'rgba(198, 246, 59, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
