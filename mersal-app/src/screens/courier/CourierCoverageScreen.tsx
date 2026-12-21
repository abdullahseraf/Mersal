import React, { useCallback, useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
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
import { errorMessage, mersalApi } from '../../services/api';
import { colors, spacing } from '../../theme';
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
          <MapContainer height={240}>
            <MapMarker type="courier" />
          </MapContainer>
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
});
