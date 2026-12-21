import React, { useCallback, useState } from 'react';
import { ScrollView, View, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  AnimatedEntrance,
  AppHeader,
  DocumentRow,
  FilterChip,
  MersalButton,
  MersalInput,
  MersalText,
  ScreenContainer,
  SectionHeader,
  VehicleCard,
} from '../../components';
import { CourierRegistrationDetail, errorMessage, mersalApi } from '../../services/api';
import { colors, spacing } from '../../theme';
import { useFooterPadding } from '../../hooks';
import { haptics } from '../../utils/haptics';
import { pickImageDataUrl } from '../../utils/imagePicker';

type DocKey = 'idFrontUrl' | 'idBackUrl' | 'vehiclePhotoUrl';

const VEHICLE_TYPES: { value: 'motorcycle' | 'car' | 'bicycle'; label: string }[] = [
  { value: 'motorcycle', label: 'دراجة نارية' },
  { value: 'car', label: 'سيارة' },
  { value: 'bicycle', label: 'دراجة هوائية' },
];

/**
 * D5.1 معلومات المركبة + D5.2 الوثائق — Wired to backend
 */
export const CourierVehicleScreen: React.FC = () => {
  const footerPadding = useFooterPadding();
  const [detail, setDetail] = useState<CourierRegistrationDetail | null>(null);
  const [vehicleType, setVehicleType] = useState<'motorcycle' | 'car' | 'bicycle'>('motorcycle');
  const [vehicleModel, setVehicleModel] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState<DocKey | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await mersalApi.courier.status();
      setDetail(res);
      setVehicleType(res.vehicleType);
      setVehicleModel(res.vehicleModel);
      setPlateNumber(res.plateNumber);
    } catch {
      // Ignore if not registered yet
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleSaveVehicle = async () => {
    if (vehicleModel.trim().length < 2 || plateNumber.trim().length < 3) {
      Alert.alert('تنبيه', 'يرجى إدخال طراز المركبة ورقم اللوحة بشكل صحيح');
      return;
    }
    setSaving(true);
    try {
      await mersalApi.courier.updateVehicle({
        vehicleType,
        vehicleModel: vehicleModel.trim(),
        plateNumber: plateNumber.trim(),
      });
      haptics.success();
      await load();
      Alert.alert('تم الحفظ', 'تم تحديث بيانات المركبة بنجاح');
    } catch (err) {
      Alert.alert('تعذّر الحفظ', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // The server only accepts document changes after a rejection; an approved or in-review
  // file is locked, so we explain that instead of letting the tap fail silently.
  const handleDocPress = async (key: DocKey) => {
    if (uploadingDoc) return;
    if (detail?.registrationStatus === 'approved') {
      Alert.alert('الوثيقة معتمدة', 'تم اعتماد وثائقك. لتعديلها تواصل مع الدعم.');
      return;
    }
    if (detail?.registrationStatus === 'underReview') {
      Alert.alert('قيد المراجعة', 'طلبك قيد المراجعة حالياً، لا يمكن تعديل الوثائق قبل الرد.');
      return;
    }
    const picked = await pickImageDataUrl();
    if (picked.status === 'denied') {
      Alert.alert('الصلاحية مطلوبة', 'يرجى السماح بالوصول للصور لاختيار الوثيقة');
      return;
    }
    if (picked.status === 'error') {
      Alert.alert('تعذّر الفتح', 'تعذر فتح معرض الصور');
      return;
    }
    if (picked.status !== 'ok') return;
    setUploadingDoc(key);
    try {
      await mersalApi.courier.uploadDocuments({ [key]: picked.dataUrl });
      haptics.success();
      await load();
    } catch (err) {
      Alert.alert('تعذّر رفع الوثيقة', errorMessage(err));
    } finally {
      setUploadingDoc(null);
    }
  };

  const typeLabel =
    VEHICLE_TYPES.find((v) => v.value === vehicleType)?.label ?? 'دراجة نارية';

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="المركبة والوثائق" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: footerPadding }]}
      >
        <AnimatedEntrance delay={20}>
          <VehicleCard
            vehicleType={typeLabel}
            model={vehicleModel || 'غير محدد'}
            plateNumber={plateNumber || '—'}
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={50} style={styles.section}>
          <SectionHeader title="تحديث بيانات المركبة" />
          <View style={styles.chips}>
            {VEHICLE_TYPES.map((v) => (
              <FilterChip
                key={v.value}
                label={v.label}
                selected={vehicleType === v.value}
                onPress={() => setVehicleType(v.value)}
              />
            ))}
          </View>
          <MersalInput
            label="طراز المركبة"
            value={vehicleModel}
            onChangeText={setVehicleModel}
            placeholder="مثال: هونداي 150cc"
          />
          <MersalInput
            label="رقم اللوحة"
            value={plateNumber}
            onChangeText={setPlateNumber}
            placeholder="مثال: دمشق 482910"
          />
          <MersalButton
            title={saving ? 'جاري الحفظ...' : 'حفظ بيانات المركبة'}
            loading={saving}
            onPress={handleSaveVehicle}
          />
        </AnimatedEntrance>

        <AnimatedEntrance delay={90} style={styles.section}>
          <SectionHeader title="الوثائق الرسمية" />
          <DocumentRow
            title="الهوية الشخصية (الوجه الأمامي)"
            subtitle={uploadingDoc === 'idFrontUrl' ? 'جاري الرفع...' : detail?.idFrontUrl ? 'تم الرفع' : 'غير مرفقة'}
            status={detail?.idFrontUrl ? 'uploaded' : 'missing'}
            onPress={() => handleDocPress('idFrontUrl')}
          />
          <DocumentRow
            title="الهوية الشخصية (الوجه الخلفي)"
            subtitle={uploadingDoc === 'idBackUrl' ? 'جاري الرفع...' : detail?.idBackUrl ? 'تم الرفع' : 'غير مرفقة'}
            status={detail?.idBackUrl ? 'uploaded' : 'missing'}
            onPress={() => handleDocPress('idBackUrl')}
          />
          <DocumentRow
            title="صورة المركبة"
            subtitle={uploadingDoc === 'vehiclePhotoUrl' ? 'جاري الرفع...' : detail?.vehiclePhotoUrl ? 'تم الرفع' : 'اختيارية'}
            status={detail?.vehiclePhotoUrl ? 'uploaded' : 'missing'}
            onPress={() => handleDocPress('vehiclePhotoUrl')}
          />
          {detail?.rejectionReason ? (
            <MersalText variant="caption" color={colors.status.error}>
              ملاحظة الإدارة: {detail.rejectionReason}
            </MersalText>
          ) : null}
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
