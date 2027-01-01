import React from 'react';
import { TouchableOpacity, View, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { MersalIcon, MersalText, StatusBadge, StatusTone } from '../common';

export type DocumentStatus =
  | 'missing'
  | 'optional'
  | 'uploaded'
  | 'expiringSoon'
  | 'expired'
  | 'rejected';

const STATUS_META: Record<DocumentStatus, { label: string; tone: StatusTone }> = {
  missing: { label: 'مطلوب', tone: 'warning' },
  optional: { label: 'اختياري', tone: 'info' },
  uploaded: { label: 'مرفوع', tone: 'success' },
  expiringSoon: { label: 'قريب الانتهاء', tone: 'warning' },
  expired: { label: 'منتهي', tone: 'error' },
  rejected: { label: 'مرفوض', tone: 'error' },
};

export interface DocumentRowProps {
  title: string;
  subtitle?: string;
  status: DocumentStatus;
  onPress?: () => void;
}

export const DocumentRow: React.FC<DocumentRowProps> = ({
  title,
  subtitle,
  status,
  onPress,
}) => {
  const meta = STATUS_META[status];

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.row}>
      <View style={styles.iconBox}>
        <MersalIcon
          name={status === 'uploaded' ? 'document-check' : 'document-plus'}
          size={22}
          color={colors.action.primary}
        />
      </View>
      <View style={styles.textWrap}>
        <MersalText variant="bodyMedium">{title}</MersalText>
        {subtitle && (
          <MersalText variant="caption" color={colors.text.secondary}>
            {subtitle}
          </MersalText>
        )}
      </View>
      <StatusBadge label={meta.label} tone={meta.tone} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.background.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
});
