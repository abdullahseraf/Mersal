import React from 'react';
import { ScrollView, View, TouchableOpacity, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  EmptyState,
  MersalIcon,
  MersalText,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C1_FAVORITE_COURIERS>;

/**
 * C1.2 المندوبون المفضلون — Literal Figma layout (2-column grid)
 */
export const FavoriteCouriersScreen: React.FC<Props> = ({ navigation }) => {
  const { favoriteCouriers } = useOrders();
  const favList = favoriteCouriers.filter((c) => c.isFavorite !== false);

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="مندوبوك المفضلون" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <SectionHeader title={`${favList.length} مندوبين مفضلين`} />
        </AnimatedEntrance>

        {favList.length === 0 ? (
          <EmptyState
            icon="heart"
            title="لا يوجد مندوبون مفضلون بعد"
            description="أضف المندوبين المفضلين لديك بعد إتمام أي طلب لطلبهم بسرعة لاحقاً."
          />
        ) : (
          <View style={styles.grid}>
            {favList.map((c, idx) => (
              <AnimatedEntrance key={c.id} delay={50 + idx * 40} style={styles.gridItem}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() =>
                    navigation.navigate(ROUTES.C1_COURIER_PROFILE, { courierId: c.id })
                  }
                  style={styles.card}
                >
                  <View style={styles.avatarRing}>
                    <MersalIcon name="user-1" size={24} color={colors.action.primary} />
                  </View>
                  <MersalText variant="h3" align="center" numberOfLines={1}>
                    {c.name}
                  </MersalText>
                  <View style={styles.meta}>
                    <MersalIcon name="star-1" size={14} color={colors.action.primary} />
                    <MersalText variant="caption" color={colors.text.secondary}>
                      {c.rating} · {c.completedDeliveries} توصيلة
                    </MersalText>
                  </View>
                </TouchableOpacity>
              </AnimatedEntrance>
            ))}
          </View>
        )}

        <AnimatedEntrance delay={200}>
          <MersalText variant="caption" color={colors.text.secondary} align="center">
            اضغط على أي مندوب لعرض ملفه وتقييماته أو لطلب التوصيل منه مباشرة.
          </MersalText>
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  gridItem: {
    width: '47.8%',
  },
  card: {
    height: 154,
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  avatarRing: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: 'rgba(198, 246, 59, 0.12)',
    borderWidth: 1.5,
    borderColor: colors.action.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
