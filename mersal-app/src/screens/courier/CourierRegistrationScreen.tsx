import React, { useEffect, useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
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
import { isValidLettersOnlyName, stripNonLetters } from '../../utils/validation';
import { CourierStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';

const VEHICLES: { label: string; value: 'motorcycle' | 'car' | 'bicycle' }[] = [
  { label: 'دراجة نارية', value: 'motorcycle' },
  { label: 'سيارة', value: 'car' },
  { label: 'دراجة هوائية', value: 'bicycle' },
];

/**
 * D1.2 المعلومات الشخصية + D1.3 نوع المركبة + D1.4 رفع الوثائق (هوية أمامي/خلفي + مركبة بدون رخصة)
 */
export const CourierRegistrationScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<CourierStackParamList>>();
  const insets = useSafeAreaInsets();
  const { user } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState(user?.name ?? '');
  const [nationalId, setNationalId] = useState('');
  const [vehicle, setVehicle] = useState<'motorcycle' | 'car' | 'bicycle'>('motorcycle');
  const [vehicleModel, setVehicleModel] = useState('');
  const [plate, setPlate] = useState('');

  const [idFrontData, setIdFrontData] = useState<string | undefined>();
  const [idBackData, setIdBackData] = useState<string | undefined>();
  const [vehiclePhotoData, setVehiclePhotoData] = useState<string | undefined>();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    mersalApi.courier
      .status()
      .then((res) => {
        if (res.registrationStatus === 'underReview') {
          navigation.replace(ROUTES.D1_UNDER_REVIEW);
        }
      })
      .catch(() => {});
  }, [navigation]);

  const pickImage = async (setter: (uri: string) => void) => {
    setError(undefined);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError('يرجى السماح بالوصول للصور لاختيار الوثيقة');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.35,
        base64: true,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const value = asset.base64
          ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;
        if (value.length > 440_000) {
          setError('حجم الصورة كبير جداً، يرجى اختيار صورة أصغر أو قصّها.');
          return;
        }
        haptics.selection();
        setter(value);
      }
    } catch {
      setError('تعذر فتح معرض الصور');
    }
  };

  const handleNext = async () => {
    setError(undefined);
    if (step === 1) {
      if (!isValidLettersOnlyName(fullName)) {
        setError('يرجى إدخال الاسم الكامل بالأحرف فقط بدون أرقام أو رموز');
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
      if (vehicle !== 'bicycle' && plate.trim().length < 3) {
        setError('يرجى إدخال رقم اللوحة');
        return;
      }
      haptics.light();
      setStep(3);
      return;
    }

    if (!idFrontData || !idBackData) {
      setError('يرجى رفع صورة الهوية الشخصية من الوجهين الأمامي والخلفي');
      return;
    }

    setSubmitting(true);
    try {
      await mersalApi.courier.register({
        fullName: fullName.trim(),
        nationalId: nationalId.trim(),
        vehicleType: vehicle,
        ...(vehicleModel.trim().length >= 2 ? { vehicleModel: vehicleModel.trim() } : {}),
        plateNumber: plate.trim() || (vehicle === 'bicycle' ? 'دراجة هوائية' : ''),
        idFrontUrl: idFrontData,
        idBackUrl: idBackData,
        vehiclePhotoUrl: vehiclePhotoData,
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
                onChangeText={(t) => setFullName(stripNonLetters(t))}
                placeholder="الاسم الثلاثي (أحرف فقط)"
              />
              <MersalInput
                label="الرقم الوطني"
                value={nationalId}
                onChangeText={setNationalId}
                keyboardType="number-pad"
                placeholder="010XXXXXXXX"
              />
              <PhotoSlot
                label="صورة الهوية الشخصية (الوجه الأمامي)"
                uri={idFrontData}
                state={idFrontData ? 'filled' : 'empty'}
                onPress={() => pickImage(setIdFrontData)}
              />
              <PhotoSlot
                label="صورة الهوية الشخصية (الوجه الخلفي)"
                uri={idBackData}
                state={idBackData ? 'filled' : 'empty'}
                onPress={() => pickImage(setIdBackData)}
              />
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
                label="طراز المركبة"
                value={vehicleModel}
                onChangeText={setVehicleModel}
                placeholder="مثال: هونداي 150cc · 2022"
              />
              <MersalInput
                label={vehicle === 'bicycle' ? 'رقم اللوحة (اختياري للدراجة الهوائية)' : 'رقم اللوحة'}
                value={plate}
                onChangeText={setPlate}
                placeholder={vehicle === 'bicycle' ? 'غير مطلوب للدراجة الهوائية' : 'مثال: دمشق 482910'}
              />
              <PhotoSlot
                label="صورة المركبة"
                uri={vehiclePhotoData}
                state={vehiclePhotoData ? 'filled' : 'empty'}
                onPress={() => pickImage(setVehiclePhotoData)}
              />
            </AnimatedEntrance>
          )}

          {step === 3 && (
            <AnimatedEntrance delay={20} style={styles.section}>
              <SectionHeader title="مراجعة البيانات قبل الإرسال" />
              <View style={styles.reviewCard}>
                <View style={styles.reviewRow}>
                  <MersalText variant="caption" color={colors.text.secondary}>الاسم الكامل</MersalText>
                  <MersalText variant="bodyMedium">{fullName.trim()}</MersalText>
                </View>
                <View style={styles.reviewRow}>
                  <MersalText variant="caption" color={colors.text.secondary}>الرقم الوطني</MersalText>
                  <MersalText variant="bodyMedium">{nationalId.trim()}</MersalText>
                </View>
                <View style={styles.reviewRow}>
                  <MersalText variant="caption" color={colors.text.secondary}>المركبة</MersalText>
                  <MersalText variant="bodyMedium">
                    {VEHICLES.find((v) => v.value === vehicle)?.label}
                    {vehicleModel.trim() ? ` · ${vehicleModel.trim()}` : ''}
                  </MersalText>
                </View>
                {plate.trim() ? (
                  <View style={styles.reviewRow}>
                    <MersalText variant="caption" color={colors.text.secondary}>رقم اللوحة</MersalText>
                    <MersalText variant="bodyMedium">{plate.trim()}</MersalText>
                  </View>
                ) : null}
              </View>
              <SectionHeader title="الوثائق المرفوعة (اضغط لتغييرها)" />
              <DocumentRow
                title="صورة الهوية (الوجه الأمامي)"
                subtitle={idFrontData ? 'تم إرفاق الصورة بنجاح' : 'مطلوب — اضغط للاختيار'}
                status={idFrontData ? 'uploaded' : 'missing'}
                onPress={() => pickImage(setIdFrontData)}
              />
              <DocumentRow
                title="صورة الهوية (الوجه الخلفي)"
                subtitle={idBackData ? 'تم إرفاق الصورة بنجاح' : 'مطلوب — اضغط للاختيار'}
                status={idBackData ? 'uploaded' : 'missing'}
                onPress={() => pickImage(setIdBackData)}
              />
              <DocumentRow
                title="صورة المركبة"
                subtitle={vehiclePhotoData ? 'تم إرفاق الصورة بنجاح' : 'اختياري — اضغط للاختيار'}
                status={vehiclePhotoData ? 'uploaded' : 'optional'}
                onPress={() => pickImage(setVehiclePhotoData)}
              />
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
  reviewCard: {
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
});
