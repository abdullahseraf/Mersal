import React, { useState } from 'react';
import {
  ScrollView,
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  DocumentRow,
  FilterChip,
  MersalButton,
  MersalInput,
  PhotoSlot,
  ScreenContainer,
  SectionHeader,
  Stepper,
} from '../../components';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

const VEHICLES = ['دراجة نارية', 'سيارة', 'دراجة هوائية'];

/**
 * D1.2 المعلومات الشخصية + D1.3 نوع المركبة + D1.4 رفع الوثائق + D1.5 المراجعة
 */
export const CourierRegistrationScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState('أحمد الحموي');
  const [nationalId, setNationalId] = useState('');
  const [vehicle, setVehicle] = useState(VEHICLES[0]);
  const [plate, setPlate] = useState('');

  const handleNext = () => {
    haptics.light();
    if (step < 3) {
      setStep((s) => (s + 1) as 1 | 2 | 3);
    } else {
      haptics.success();
      navigation.replace(ROUTES.D1_UNDER_REVIEW);
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        title="تسجيل المندوب"
        onBackPress={() => {
          if (step > 1) {
            setStep((s) => (s - 1) as 1 | 2 | 3);
          } else {
            navigation.goBack();
          }
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <Stepper total={3} current={step} label={`الخطوة ${step} من 3`} />

          {step === 1 && (
            <AnimatedEntrance delay={20} style={styles.section}>
              <SectionHeader title="المعلومات الشخصية والهوية" />
              <MersalInput
                label="الاسم الكامل"
                value={fullName}
                onChangeText={setFullName}
                placeholder="الاسم الثلاثي"
              />
              <MersalInput
                label="الرقم الوطني"
                value={nationalId}
                onChangeText={setNationalId}
                keyboardType="number-pad"
                placeholder="010XXXXXXXX"
              />
              <PhotoSlot label="صورة الهوية الشخصية (الوجه الأمامي)" />
            </AnimatedEntrance>
          )}

          {step === 2 && (
            <AnimatedEntrance delay={20} style={styles.section}>
              <SectionHeader title="نوع المركبة وتفاصيلها" />
              <View style={styles.chips}>
                {VEHICLES.map((v) => (
                  <FilterChip
                    key={v}
                    label={v}
                    selected={vehicle === v}
                    onPress={() => setVehicle(v)}
                  />
                ))}
              </View>
              <MersalInput
                label="رقم اللوحة"
                value={plate}
                onChangeText={setPlate}
                placeholder="مثال: دمشق 482910"
              />
              <PhotoSlot label="صورة المركبة" />
            </AnimatedEntrance>
          )}

          {step === 3 && (
            <AnimatedEntrance delay={20} style={styles.section}>
              <SectionHeader title="رفع الوثائق والمراجعة" />
              <DocumentRow title="صورة الهوية الشخصية" status="uploaded" />
              <DocumentRow title="رخصة القيادة" status="uploaded" />
              <DocumentRow title="ميكانيك المركبة" status="missing" />
            </AnimatedEntrance>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <MersalButton
            title={step < 3 ? 'التالي' : 'إرسال طلب التسجيل'}
            onPress={handleNext}
          />
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
