import React from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  ListRow,
  ProfileHeaderCard,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { useApp } from '../../hooks';
import { ROUTES } from '../../constants/routes';
import { spacing } from '../../theme';

/**
 * S4.1 الملف الشخصي — Literal Figma layout
 */
export const ProfileScreen: React.FC = () => {
  const { user, activeMode } = useApp();
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="الملف الشخصي" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <ProfileHeaderCard
            name={user?.name ?? (activeMode === 'courier' ? 'أحمد الحموي' : 'أحمد')}
            phone={user?.phone ?? '+963 944 123 456'}
            role={activeMode}
            avatarUrl={user?.avatarUrl}
            rating={activeMode === 'courier' ? 4.9 : undefined}
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.section}>
          <SectionHeader title="معلومات الحساب" />
          <ListRow
            icon="edit-1"
            title="تعديل الملف الشخصي"
            subtitle="الاسم والصورة الشخصية"
            onPress={() => navigation.navigate(ROUTES.S4_EDIT_PROFILE)}
          />
          {activeMode === 'customer' ? (
            <>
              <ListRow
                icon="location-1"
                title="العناوين المحفوظة"
                subtitle="إدارة عناوين الاستلام والتسليم"
                onPress={() => navigation.navigate(ROUTES.C4_SAVED_ADDRESSES)}
              />
              <ListRow
                icon="heart"
                title="المندوبون المفضلون"
                onPress={() => navigation.navigate(ROUTES.C1_FAVORITE_COURIERS)}
              />
            </>
          ) : (
            <>
              <ListRow
                icon="settings"
                title="معلومات المركبة"
                onPress={() => navigation.navigate(ROUTES.D5_VEHICLE_INFO)}
              />
              <ListRow
                icon="location-1"
                title="نطاق الاستقبال"
                onPress={() => navigation.navigate(ROUTES.D5_COVERAGE_AREA)}
              />
            </>
          )}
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
