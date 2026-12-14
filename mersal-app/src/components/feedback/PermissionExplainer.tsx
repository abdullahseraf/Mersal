import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalButton, MersalIcon, MersalText } from '../common';

export type PermissionType = 'location' | 'notifications';

export interface PermissionExplainerProps {
  type: PermissionType;
  onAllow: () => void;
  onSkip?: () => void;
}

export const PermissionExplainer: React.FC<PermissionExplainerProps> = ({
  type,
  onAllow,
  onSkip,
}) => {
  const isLocation = type === 'location';

  return (
    <View style={styles.card}>
      <View style={styles.iconBox}>
        <MersalIcon
          name={isLocation ? 'location-1' : 'bell'}
          size={36}
          color={colors.action.primary}
        />
      </View>
      <MersalText variant="h2" align="center">
        {isLocation ? 'تفعيل الموقع الجغرافي' : 'تفعيل الإشعارات'}
      </MersalText>
      <MersalText variant="body" color={colors.text.secondary} align="center">
        {isLocation
          ? 'نحتاج إلى موقعك لتحديد نقطة الاستلام بدقة وإيجاد أقرب مندوب متاح لك.'
          : 'لتبقى على اطلاع فوري بحالة طلبك ووصول المندوب.'}
      </MersalText>
      <View style={styles.actions}>
        <MersalButton title="السماح الآن" onPress={onAllow} />
        {onSkip && <MersalButton title="لاحقاً" variant="outline" onPress={onSkip} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  iconBox: {
    width: 76,
    height: 76,
    borderRadius: radius.xl,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  actions: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
