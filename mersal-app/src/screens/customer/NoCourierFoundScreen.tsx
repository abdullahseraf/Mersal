import React from 'react';
import { View, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { AnimatedEntrance, MersalButton, MersalIcon, MersalText } from '../../components';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, shadows, spacing } from '../../theme';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C3_NO_COURIER_FOUND>;

/**
 * C3.2 لا يوجد مندوب متاح — Literal Figma layout
 */
export const NoCourierFoundScreen: React.FC<Props> = ({ navigation, route }) => {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <AnimatedEntrance delay={40} style={styles.cardWrap}>
        <View style={[styles.card, shadows.overlay]}>
          <MersalIcon name="search" size={32} color={colors.text.secondary} />
          <MersalText variant="h2" align="center">
            لا يوجد مندوب متاح الآن
          </MersalText>
          <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
            يرجى المحاولة مجدداً بعد قليل
          </MersalText>
          <MersalButton
            title="إعادة المحاولة"
            onPress={() =>
              navigation.replace(ROUTES.C3_SEARCHING_COURIER, { orderId: route.params.orderId })
            }
            style={styles.btn}
          />
        </View>
      </AnimatedEntrance>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  cardWrap: {
    width: '100%',
  },
  card: {
    width: '100%',
    backgroundColor: colors.background.base,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing['2xl'],
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  btn: {
    width: '100%',
    marginTop: spacing.md,
  },
});
