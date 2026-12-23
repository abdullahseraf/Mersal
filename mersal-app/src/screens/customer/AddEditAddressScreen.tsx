import React, { useRef, useState } from 'react';
import {
  ScrollView,
  View,
  ImageBackground,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import MapView, { Region } from '../../components/map/maps';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  MapMarker,
  MersalButton,
  MersalInput,
  MersalText,
  ScreenContainer,
  Switch,
} from '../../components';
import { useOrders } from '../../hooks';
import { CustomerStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { images } from '../../assets/images';
import { colors, radius, spacing, typography } from '../../theme';
import { haptics } from '../../utils/haptics';
import { errorMessage } from '../../services/api';
import { searchPlace } from '../../services/geocode';

type Props = NativeStackScreenProps<CustomerStackParamList, typeof ROUTES.C4_ADD_EDIT_ADDRESS>;

/**
 * C4.3 إضافة وتعديل عنوان — Literal Figma layout
 */
export const AddEditAddressScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { savedAddresses, addSavedAddress, updateSavedAddress, removeSavedAddress } = useOrders();
  const existing = route.params?.addressId
    ? savedAddresses.find((a) => a.id === route.params.addressId)
    : undefined;

  const [label, setLabel] = useState(existing?.label ?? '');
  const [details, setDetails] = useState(existing?.details ?? '');
  const [isDefault, setIsDefault] = useState(existing?.isDefault ?? false);
  const [busy, setBusy] = useState(false);
  const [coords, setCoords] = useState({
    latitude: existing?.latitude ?? 33.5138,
    longitude: existing?.longitude ?? 36.2765,
  });
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const mapRef = useRef<MapView | null>(null);

  const initialRegion: Region = {
    latitude: coords.latitude,
    longitude: coords.longitude,
    latitudeDelta: existing ? 0.01 : 0.035,
    longitudeDelta: existing ? 0.01 : 0.035,
  };

  const handleSearch = async () => {
    const query = search.trim();
    if (query.length < 2 || searching) return;
    setSearching(true);
    setSearchError(null);
    const hit = await searchPlace(query);
    setSearching(false);
    if (!hit) {
      setSearchError('ما لقينا هالمكان، جرّب اسم الحي أو المنطقة');
      return;
    }
    setCoords({ latitude: hit.latitude, longitude: hit.longitude });
    mapRef.current?.animateToRegion(
      { latitude: hit.latitude, longitude: hit.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 },
      350
    );
    if (!details.trim()) setDetails(hit.label);
  };

  const canSave = label.trim().length >= 2 && details.trim().length >= 4;

  const handleSave = async () => {
    const area = details.split('،')[0]?.trim() || 'دمشق';
    setBusy(true);
    try {
      if (existing) {
        await updateSavedAddress(existing.id, {
          label: label.trim(),
          details: details.trim(),
          area,
          latitude: coords.latitude,
          longitude: coords.longitude,
          isDefault,
        });
      } else {
        await addSavedAddress({
          label: label.trim(),
          details: details.trim(),
          area,
          latitude: coords.latitude,
          longitude: coords.longitude,
          isDefault,
        });
      }
      haptics.success();
      navigation.goBack();
    } catch (err) {
      Alert.alert('تعذّر حفظ العنوان', errorMessage(err));
      setBusy(false);
    }
  };

  const handleRemove = () => {
    if (!existing) return;
    Alert.alert('حذف العنوان', `هل أنت متأكد من حذف "${existing.label}"؟`, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await removeSavedAddress(existing.id);
            haptics.light();
            navigation.goBack();
          } catch (err) {
            Alert.alert('تعذّر حذف العنوان', errorMessage(err));
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title={existing ? 'تعديل العنوان' : 'إضافة عنوان'} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <AnimatedEntrance delay={20}>
            <View style={styles.searchBox}>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="ابحث عن حي أو شارع أو مكان..."
                placeholderTextColor={colors.text.secondary}
                style={styles.searchInput}
                returnKeyType="search"
                onSubmitEditing={handleSearch}
              />
              {searching && <ActivityIndicator size="small" color={colors.action.primary} />}
            </View>
            {searchError ? (
              <MersalText variant="caption" color={colors.status.error}>
                {searchError}
              </MersalText>
            ) : null}
            <View style={styles.mapPreview}>
              {Platform.OS === 'web' ? (
                <ImageBackground source={images.cityMapBg} resizeMode="cover" style={styles.mapBg}>
                  <View style={styles.mapOverlay}>
                    <MapMarker type="pickup" />
                  </View>
                </ImageBackground>
              ) : (
                <>
                  <MapView
                    ref={mapRef}
                    style={StyleSheet.absoluteFill}
                    initialRegion={initialRegion}
                    onRegionChangeComplete={(r) =>
                      setCoords({ latitude: r.latitude, longitude: r.longitude })
                    }
                    userInterfaceStyle="dark"
                    showsUserLocation
                    showsMyLocationButton={false}
                  />
                  <View pointerEvents="none" style={styles.pinCenter}>
                    <View style={styles.hintPill}>
                      <MersalText variant="caption" color={colors.text.primary}>
                        اسحب الخريطة لتعديل الموقع
                      </MersalText>
                    </View>
                    <MapMarker type="pickup" />
                  </View>
                </>
              )}
            </View>
          </AnimatedEntrance>

          <AnimatedEntrance delay={70}>
            <MersalInput
              label="اسم العنوان"
              placeholder="مثال: المنزل، العمل"
              value={label}
              onChangeText={setLabel}
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={120}>
            <MersalInput
              label="العنوان بالتفصيل"
              placeholder="الحي، الشارع، البناء، الطابق"
              value={details}
              onChangeText={setDetails}
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={160}>
            <Switch
              value={isDefault}
              onValueChange={setIsDefault}
              label="تعيين كعنوان افتراضي"
            />
          </AnimatedEntrance>

          {existing && (
            <AnimatedEntrance delay={200}>
              <MersalButton
                title="حذف العنوان"
                variant="danger"
                size="small"
                disabled={busy}
                onPress={handleRemove}
              />
            </AnimatedEntrance>
          )}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <MersalButton title="حفظ العنوان" disabled={!canSave} loading={busy} onPress={handleSave} />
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
    gap: spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    flex: 1,
    height: 46,
    color: colors.text.primary,
    ...typography.bodyMedium,
    textAlign: 'right',
  },
  pinCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  mapPreview: {
    height: 220,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    backgroundColor: colors.background.base,
  },
  mapBg: {
    flex: 1,
  },
  mapOverlay: {
    flex: 1,
    backgroundColor: 'rgba(11, 18, 31, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  hintPill: {
    backgroundColor: 'rgba(16, 24, 40, 0.9)',
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
