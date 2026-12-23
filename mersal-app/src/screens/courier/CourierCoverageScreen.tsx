import React, { useCallback, useState } from 'react';
import { Platform, ScrollView, View, StyleSheet } from 'react-native';
import MapView, { Circle, Marker } from '../../components/map/maps';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import {
  AnimatedEntrance,
  AppHeader,
  FilterChip,
  MapMarker,
  MersalButton,
  MersalText,
  ScreenContainer,
  SectionHeader,
} from '../../components';
import { errorMessage, mersalApi } from '../../services/api';
import { colors, radius, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { getMockCourierCoords } from '../../services/devLocation';

const RADII: { label: string; km: number }[] = [
  { label: '3 كم', km: 3 },
  { label: '5 كم', km: 5 },
  { label: '10 كم', km: 10 },
  { label: 'كل دمشق', km: 35 },
];

/**
 * D5.3 نطاق الاستقبال — Syncs coverageRadiusKm and GPS location with backend
 */
export const CourierCoverageScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState(RADII[1]);
  const [center, setCenter] = useState({ latitude: 33.5138, longitude: 36.2765 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();

  useFocusEffect(
    useCallback(() => {
      mersalApi.courier
        .status()
        .then((res) => {
          const match = RADII.find((r) => r.km === res.coverageRadiusKm);
          if (match) setSelected(match);
        })
        .catch(() => {});
      const mock = getMockCourierCoords();
      if (mock) {
        setCenter(mock);
      } else if (Platform.OS !== 'web') {
        Location.getForegroundPermissionsAsync()
          .then((perm) => (perm.granted ? Location.getCurrentPositionAsync({}) : null))
          .then((pos) => {
            if (pos) setCenter({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
          })
          .catch(() => {});
      }
    }, [])
  );

  const handleSave = async () => {
    setSaving(true);
    setError(undefined);
    try {
      await mersalApi.courier.coverage(selected.km);
      try {
        const mock = getMockCourierCoords();
        if (mock) {
          await mersalApi.courier.updateLocation(mock.latitude, mock.longitude);
        } else {
          const perm = await Location.getForegroundPermissionsAsync();
          if (perm.granted) {
            const pos = await Location.getCurrentPositionAsync({});
            await mersalApi.courier.updateLocation(pos.coords.latitude, pos.coords.longitude);
          }
        }
      } catch {
        // Ignore if GPS unavailable
      }
      haptics.success();
      navigation.goBack();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="نطاق الاستقبال" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <AnimatedEntrance delay={20}>
          <View style={styles.mapWrap}>
            {Platform.OS !== 'web' ? (
              <MapView
                style={StyleSheet.absoluteFill}
                region={{
                  latitude: center.latitude,
                  longitude: center.longitude,
                  latitudeDelta: Math.max(0.06, selected.km * 0.028),
                  longitudeDelta: Math.max(0.06, selected.km * 0.028),
                }}
                userInterfaceStyle="dark"
              >
                <Circle
                  center={center}
                  radius={selected.km * 1000}
                  strokeColor="rgba(198, 246, 59, 0.85)"
                  fillColor="rgba(198, 246, 59, 0.14)"
                  strokeWidth={2}
                />
                <Marker coordinate={center} title="موقعك الحالي">
                  <MapMarker type="courier" />
                </Marker>
              </MapView>
            ) : (
              <View style={styles.webFallback}>
                <MapMarker type="courier" />
                <MersalText variant="caption" color={colors.text.secondary}>
                  نطاق التغطية: {selected.label}
                </MersalText>
              </View>
            )}
          </View>
        </AnimatedEntrance>

        <AnimatedEntrance delay={70} style={styles.section}>
          <SectionHeader title="اختر نطاق استقبال الطلبات" />
          <MersalText variant="bodyMedium" color="rgba(152, 162, 179, 1)">
            ستظهر لك الطلبات الجديدة ضمن مسافة {selected.label} من موقعك الحالي.
          </MersalText>
          <View style={styles.chips}>
            {RADII.map((r) => (
              <FilterChip
                key={r.label}
                label={r.label}
                selected={selected.km === r.km}
                onPress={() => {
                  haptics.selection();
                  setSelected(r);
                }}
              />
            ))}
          </View>
          {error ? (
            <MersalText variant="caption" color={colors.status.error}>
              {error}
            </MersalText>
          ) : null}
        </AnimatedEntrance>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <MersalButton
          title={saving ? 'جاري الحفظ...' : 'حفظ النطاق'}
          loading={saving}
          onPress={handleSave}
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
  mapWrap: {
    height: 250,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  webFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
});
