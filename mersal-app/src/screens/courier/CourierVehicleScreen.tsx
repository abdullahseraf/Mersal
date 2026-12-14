import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import {
  AnimatedEntrance,
  AppHeader,
  DocumentRow,
  ScreenContainer,
  SectionHeader,
  VehicleCard,
} from '../../components';
import { spacing } from '../../theme';

/**
 * D5.1 معلومات المركبة + D5.2 الوثائق
 */
export const CourierVehicleScreen: React.FC = () => {
  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="المركبة والوثائق" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <VehicleCard
            vehicleType="دراجة نارية"
            model="هونداي 150cc · 2022"
            plateNumber="دمشق 482910"
            colorName="أسود"
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.section}>
          <SectionHeader title="الوثائق الرسمية" />
          <DocumentRow
            title="الهوية الشخصية"
            subtitle="سارية المفعول"
            status="uploaded"
          />
          <DocumentRow
            title="رخصة القيادة"
            subtitle="تنتهي خلال 45 يوماً"
            status="expiringSoon"
          />
          <DocumentRow
            title="ميكانيك المركبة"
            subtitle="تم التحقق"
            status="uploaded"
          />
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
  section: {
    gap: spacing.sm,
  },
});
