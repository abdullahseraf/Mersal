import React, { useState } from 'react';
import { Alert, ScrollView, View, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AnimatedEntrance,
  AppHeader,
  ListRow,
  MersalDialog,
  MersalText,
  ProfileHeaderCard,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { useApp } from '../../hooks';
import { ROUTES } from '../../constants/routes';
import { colors, spacing } from '../../theme';
import { errorMessage } from '../../services/api';

/**
 * S5.2 الإعدادات + S5.3 أ (تسجيل الخروج) + S5.3 ب (حذف الحساب)
 */
export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const { user, activeMode, canSwitchMode, switchMode, signOut, deleteAccount } = useApp();

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader type="home" title="الإعدادات" subtitle="إدارة حسابك وتفضيلات التطبيق" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <ProfileHeaderCard
            name={user?.name ?? ''}
            phone={user?.phone ?? ''}
            role={activeMode}
            avatarUrl={user?.avatarUrl}
          />
        </AnimatedEntrance>

        {/* الحساب */}
        <AnimatedEntrance delay={60} style={styles.group}>
          <SectionHeader title="الحساب" />
          <ListRow
            icon="user-1"
            title="الملف الشخصي"
            onPress={() => navigation.navigate(ROUTES.S4_PROFILE)}
          />
          {canSwitchMode && (
            <ListRow
              icon="users-more"
              title={activeMode === 'courier' ? 'التبديل إلى وضع العميل' : 'العودة إلى وضع المندوب'}
              subtitle={
                activeMode === 'courier'
                  ? 'أرسل أغراضك كعميل دون الحاجة لحساب جديد'
                  : 'ارجع لاستقبال طلبات التوصيل كمندوب'
              }
              onPress={() => switchMode(activeMode === 'courier' ? 'customer' : 'courier')}
            />
          )}
          {activeMode === 'customer' ? (
            <ListRow
              icon="location-1"
              title="العناوين المحفوظة"
              onPress={() => navigation.navigate(ROUTES.C4_SAVED_ADDRESSES)}
            />
          ) : null}
          {activeMode === 'customer' && !canSwitchMode ? (
            <ListRow
              icon="document-plus"
              title="سجّل كمندوب"
              onPress={() => navigation.navigate(ROUTES.D1_JOIN_COURIER)}
            />
          ) : activeMode === 'courier' ? (
            <>
              <ListRow
                icon="wallet"
                title="الاشتراك الشهري"
                subtitle="حالة الاشتراك وتاريخ البدء والانتهاء"
                onPress={() => navigation.navigate(ROUTES.D2_SUBSCRIPTION_STATUS)}
              />
              <ListRow
                icon="navigation"
                title="معلومات المركبة"
                onPress={() => navigation.navigate(ROUTES.D5_VEHICLE_INFO)}
              />
              <ListRow
                icon="location-1"
                title="نطاق استقبال الطلبات"
                onPress={() => navigation.navigate(ROUTES.D5_COVERAGE_AREA)}
              />
            </>
          ) : null}
        </AnimatedEntrance>

        {/* المساعدة والدعم */}
        <AnimatedEntrance delay={100} style={styles.group}>
          <SectionHeader title="المساعدة والدعم" />
          <ListRow
            icon="question-circle"
            title="مركز المساعدة والدعم"
            onPress={() => navigation.navigate(ROUTES.S6_HELP_CENTER)}
          />
          <ListRow
            icon="warning-circle"
            title="تقديم شكوى"
            onPress={() => navigation.navigate(ROUTES.S6_SUBMIT_COMPLAINT)}
          />
        </AnimatedEntrance>

        {/* حول مرسال */}
        <AnimatedEntrance delay={140} style={styles.group}>
          <SectionHeader title="حول مرسال" />
          <ListRow
            icon="info"
            title="الشروط والأحكام والخصوصية"
            onPress={() => navigation.navigate(ROUTES.S7_ABOUT_AND_TERMS)}
          />
          <ListRow
            icon="shield-cross"
            title="سياسة الأغراض الممنوعة"
            onPress={() => navigation.navigate(ROUTES.S7_PROHIBITED_ITEMS)}
          />
        </AnimatedEntrance>

        {/* إجراءات الحساب */}
        <AnimatedEntrance delay={180} style={styles.group}>
          <ListRow
            icon="logout"
            title="تسجيل الخروج"
            type="destructive"
            onPress={() => setLogoutOpen(true)}
          />
          <ListRow
            icon="trash-1"
            title="حذف الحساب"
            type="destructive"
            onPress={() => setDeleteOpen(true)}
          />
        </AnimatedEntrance>

        <MersalText variant="caption" color={colors.text.secondary} align="center">
          مرسال · الإصدار 1.0.0
        </MersalText>
      </ScrollView>

      <MersalDialog
        visible={logoutOpen}
        title="تسجيل الخروج"
        message="هل تريد تسجيل الخروج من حسابك في مرسال؟"
        confirmLabel="تسجيل الخروج"
        destructive
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          signOut();
        }}
      />

      <MersalDialog
        visible={deleteOpen}
        title="حذف الحساب نهائياً"
        message="سيتم حذف جميع بياناتك وطلباتك بشكل دائم ولا يمكن التراجع عن هذا الإجراء."
        confirmLabel="حذف الحساب"
        destructive
        onCancel={() => setDeleteOpen(false)}
        onConfirm={async () => {
          setDeleteOpen(false);
          try {
            await deleteAccount();
          } catch (err) {
            Alert.alert('تعذّر حذف الحساب', errorMessage(err));
          }
        }}
      />
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: 112,
    gap: spacing.lg,
  },
  group: {
    gap: spacing.sm,
  },
});