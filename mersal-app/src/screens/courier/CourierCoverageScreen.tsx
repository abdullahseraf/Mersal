import React, { useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  FilterChip,
  MapContainer,
  MapMarker,
  MersalButton,
  MersalText,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

const RADII = ['3 كم', '5 كم', '10 كم', 'كل دمشق'];

/**
 * D5.3 نطاق الاستقبال
 */
export const CourierCoverageScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [selectedRadius, setSelectedRadius] = useState('5 كم');

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="نطاق الاستقبال" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <MapContainer height={240}>
            <MapMarker type="courier" />
          </MapContainer>
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.section}>
          <SectionHeader title="اختر نطاق استقبال الطلبات" />
          <MersalText variant="bodyMedium" color="rgba(152, 162, 179, 1)">
            ستصلك إشعارات الطلبات الجديدة ضمن مسافة {selectedRadius} من موقعك الحالي.
          </MersalText>
          <View style={styles.chips}>
            {RADII.map((r) => (
              <FilterChip
                key={r}
                label={r}
                selected={selectedRadius === r}
                onPress={() => {
                  haptics.selection();
                  setSelectedRadius(r);
                }}
              />
            ))}
          </View>
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title="حفظ النطاق"
          onPress={() => {
            haptics.success();
            navigation.goBack();
          }}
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
