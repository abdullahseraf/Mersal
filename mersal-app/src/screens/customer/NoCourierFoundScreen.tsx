import React, { useState } from 'react';
import { Alert, View, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { AnimatedEntrance, MersalButton, MersalIcon, MersalText } from '../../components';
import { useOrders } from '../../hooks';
import { errorMessage } from '../../services/api';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, shadows, spacing } from '../../theme';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C3_NO_COURIER_FOUND>;

/**
 * C3.2 لا يوجد مندوب متاح — Literal Figma layout
 */
export const NoCourierFoundScreen: React.FC<Props> = ({ navigation, route }) => {
  const { orderId } = route.params;
  const { cancelOrder } = useOrders();
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await cancelOrder(orderId, 'لا يوجد مندوب متاح');
      navigation.popToTop();
    } catch (err) {
      Alert.alert('تعذّر إلغاء الطلب', errorMessage(err));
      setCancelling(false);
    }
  };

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
            يرجى المحاولة مجدداً بعد قليل أو إلغاء الطلب والعودة للرئيسية
          </MersalText>
          <MersalButton
            title="إعادة المحاولة"
            disabled={cancelling}
            onPress={() =>
              navigation.replace(ROUTES.C3_SEARCHING_COURIER, { orderId })
            }
            style={styles.btn}
          />
          <MersalButton
            title="إلغاء الطلب"
            variant="outline"
            loading={cancelling}
            disabled={cancelling}
            onPress={handleCancel}
            style={styles.cancelBtn}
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
  cancelBtn: {
    width: '100%',
  },
});
