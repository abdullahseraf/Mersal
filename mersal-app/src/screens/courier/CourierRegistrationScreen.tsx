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
  MersalText,
  PhotoSlot,
  ScreenContainer,
  SectionHeader,
  Stepper,
} from '../../components';
import { useApp } from '../../hooks';
import { errorMessage, mersalApi } from '../../services/api';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

const VEHICLES: { label: string; value: 'motorcycle' | 'car' | 'bicycle' }[] = [
  { label: 'دراجة نارية', value: 'motorcycle' },
  { label: 'سيارة', value: 'car' },
  { label: 'دراجة هوائية', value: 'bicycle' },
];

/**
 * D1.2 المعلومات الشخصية + D1.3 نوع المركبة + D1.4 رفع الوثائق + D1.5 المراجعة
 */
export const CourierRegistrationScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const insets = useSafeAreaInsets();
  const { user } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState(user?.name ?? '');
  const [nationalId, setNationalId] = useState('');
  const [vehicle, setVehicle] = useState<'motorcycle' | 'car' | 'bicycle'>('motorcycle');
  const [plate, setPlate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const handleNext = async () => {
    setError(undefined);
    if (step === 1) {
      if (fullName.trim().length < 2) {
        setError('يرجى إدخال الاسم الكامل');
        return;
      }
      if (nationalId.trim().length < 5) {
        setError('يرجى إدخال الرقم الوطني (5 أرقام على الأقل)');
        return;
      }
      haptics.light();
      setStep(2);
      return;
    }

    if (step === 2) {
      if (plate.trim().length < 3) {
        setError('يرجى إدخال رقم اللوحة');
        return;
      }
      haptics.light();
      setStep(3);
      return;
    }

    setSubmitting(true);
    try {
      await mersalApi.courier.register({
        fullName: fullName.trim(),
        nationalId: nationalId.trim(),
        vehicleType: vehicle,
        plateNumber: plate.trim(),
      });
      haptics.success();
      navigation.replace(ROUTES.D1_UNDER_REVIEW);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader
        title="تسجيل المندوب"
        onBackPress={() => {
          setError(undefined);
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
                    key={v.value}
                    label={v.label}
                    selected={vehicle === v.value}
                    onPress={() => setVehicle(v.value)}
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

          {error ? (
            <MersalText variant="caption" color={colors.status.error}>
              {error}
            </MersalText>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <MersalButton
            title={step < 3 ? 'التالي' : submitting ? 'جاري الإرسال...' : 'إرسال طلب التسجيل'}
            loading={submitting}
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
