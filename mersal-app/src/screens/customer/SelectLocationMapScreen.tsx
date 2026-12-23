import React, { useRef, useState } from 'react';
import {
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Platform,
  ActivityIndicator,
} from 'react-native';
import MapView, { Region } from '../../components/map/maps';
import * as Location from 'expo-location';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  AddressCard,
  AnimatedEntrance,
  MapMarker,
  MersalButton,
  MersalIcon,
  MersalText,
  SectionHeader,
} from '../../components';
import { useOrders } from '../../hooks';
import { searchPlace } from '../../services/geocode';
import { ROUTES } from '../../constants/routes';
import { colors, radius, shadows, sizes, spacing, typography } from '../../theme';

interface AreaPreset {
  name: string;
  latitude: number;
  longitude: number;
}

const DAMASCUS_AREAS: AreaPreset[] = [
  { name: 'المزة، دمشق', latitude: 33.5015, longitude: 36.249 },
  { name: 'المالكي، دمشق', latitude: 33.5175, longitude: 36.271 },
  { name: 'أبو رمانة، دمشق', latitude: 33.5162, longitude: 36.2795 },
  { name: 'الشعلان، دمشق', latitude: 33.5198, longitude: 36.2868 },
  { name: 'كفرسوسة، دمشق', latitude: 33.4958, longitude: 36.2655 },
  { name: 'الميدان، دمشق', latitude: 33.491, longitude: 36.2985 },
  { name: 'باب توما، دمشق', latitude: 33.5125, longitude: 36.3132 },
  { name: 'جرمانا، ريف دمشق', latitude: 33.4855, longitude: 36.3465 },
];

const DEFAULT_REGION: Region = {
  latitude: 33.5138,
  longitude: 36.2765,
  latitudeDelta: 0.035,
  longitudeDelta: 0.035,
};

function nearestAreaName(lat: number, lng: number): string {
  let best = DAMASCUS_AREAS[0];
  let bestDist = Infinity;
  for (const area of DAMASCUS_AREAS) {
    const d = (area.latitude - lat) ** 2 + (area.longitude - lng) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = area;
    }
  }
  return best.name;
}

/**
 * C2.2 تحديد الموقع على الخريطة & C2.2 ب تحديد موقع التسليم — Interactive MapView + Live OrderContext
 */
export const SelectLocationMapScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const isDropoff = route.name === ROUTES.C2_DROPOFF_MAP;

  const { savedAddresses, draft, updateDraft } = useOrders();
  const currentValue = isDropoff ? draft.dropoffAddress : draft.pickupAddress;

  const [selectedId, setSelectedId] = useState<string | undefined>(
    () => savedAddresses.find((a) => a.details === currentValue)?.id
  );
  const [search, setSearch] = useState('');
  const [mapAddress, setMapAddress] = useState<string>(
    currentValue || 'دمشق، ساحة الأمويين'
  );
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  // Set when the map is moved by code (preset / saved address / search result) so the
  // resulting onRegionChangeComplete does not overwrite the address we just chose.
  const programmaticMove = useRef(false);

  const filtered = savedAddresses.filter(
    (a) => a.label.includes(search) || a.details.includes(search) || a.area.includes(search)
  );

  const flyTo = (latitude: number, longitude: number) => {
    const next: Region = { latitude, longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 };
    programmaticMove.current = true;
    setRegion(next);
    mapRef.current?.animateToRegion(next, 350);
  };

  const handleRegionChangeComplete = (next: Region) => {
    setRegion(next);
    if (programmaticMove.current) {
      programmaticMove.current = false;
      return;
    }
    setSelectedId(undefined);
    setSearchError(null);
    const fallback = nearestAreaName(next.latitude, next.longitude);
    setMapAddress(fallback);
  };

  const handleRecenter = async () => {
    if (Platform.OS === 'web') return;
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) {
        setSearchError('يرجى السماح بالوصول للموقع لتحديد مكانك الحالي');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = pos.coords;
      setSelectedId(undefined);
      setSearch('');
      setSearchError(null);
      setMapAddress(nearestAreaName(latitude, longitude));
      flyTo(latitude, longitude);
    } catch {
      setSearchError('تعذّر تحديد موقعك الحالي');
    }
  };

  const handleSelectPreset = (area: AreaPreset) => {
    setSelectedId(undefined);
    setSearch('');
    setSearchError(null);
    setMapAddress(area.name);
    flyTo(area.latitude, area.longitude);
  };

  const handleSearchSubmit = async () => {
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
    setSelectedId(undefined);
    setSearch('');
    setMapAddress(hit.label);
    flyTo(hit.latitude, hit.longitude);
  };

  const handleConfirm = async () => {
    const chosen = savedAddresses.find((a) => a.id === selectedId);
    let value = chosen ? chosen.details : mapAddress || 'دمشق، ساحة الأمويين';
    let latitude = chosen ? chosen.latitude : region.latitude;
    let longitude = chosen ? chosen.longitude : region.longitude;

    // Typed text that was never searched: locate it now so the address and its coordinates match.
    const typed = search.trim();
    if (!chosen && typed) {
      setSearching(true);
      const hit = await searchPlace(typed);
      setSearching(false);
      value = hit ? hit.label : typed;
      if (hit) {
        latitude = hit.latitude;
        longitude = hit.longitude;
      }
    }

    if (isDropoff) {
      updateDraft({ dropoffAddress: value, dropoffLatitude: latitude, dropoffLongitude: longitude });
    } else {
      updateDraft({ pickupAddress: value, pickupLatitude: latitude, pickupLongitude: longitude });
    }
    navigation.goBack();
  };

  const activeLabel =
    savedAddresses.find((a) => a.id === selectedId)?.details || search.trim() || mapAddress;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.mapWrap}>
        {Platform.OS !== 'web' && (
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={region}
            onRegionChangeComplete={handleRegionChangeComplete}
            userInterfaceStyle="dark"
            showsUserLocation
            showsMyLocationButton={false}
          />
        )}

        <View pointerEvents="box-none" style={styles.overlayLayer}>
          <AnimatedEntrance
            delay={20}
            style={[styles.topBar, { top: Math.max(insets.top, spacing.md) }]}
          >
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}
              style={styles.backBtn}
            >
              <MersalIcon name="arrow-small-right" size={22} color={colors.text.primary} />
            </TouchableOpacity>
            <View style={styles.searchBox}>
              <MersalIcon name="search" size={18} color={colors.action.primary} />
              <TextInput
                value={search}
                onChangeText={(t) => {
                  setSearch(t);
                  if (t.trim()) setSelectedId(undefined);
                }}
                placeholder="ابحث عن حي أو شارع أو مكان..."
                placeholderTextColor={colors.text.secondary}
                style={styles.searchInput}
                returnKeyType="search"
                onSubmitEditing={handleSearchSubmit}
              />
              {searching ? (
                <ActivityIndicator size="small" color={colors.action.primary} />
              ) : search.trim().length > 0 ? (
                <TouchableOpacity
                  onPress={handleSearchSubmit}
                  activeOpacity={0.75}
                  style={styles.searchGoBtn}
                >
                  <MersalText variant="caption" color={colors.text.onAction}>
                    بحث
                  </MersalText>
                </TouchableOpacity>
              ) : null}
            </View>
          </AnimatedEntrance>

          {Platform.OS !== 'web' && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleRecenter}
              style={styles.recenterBtn}
              accessibilityLabel="موقعي الحالي"
            >
              <MersalIcon name="navigation" size={18} color={colors.action.primary} />
            </TouchableOpacity>
          )}

          <View pointerEvents="none" style={styles.pinCenter}>
            <View style={styles.hintPill}>
              <MersalText variant="caption" color={colors.text.primary}>
                {isDropoff ? 'حرّك الخريطة لتحديد موقع التسليم' : 'حرّك الخريطة لتحديد موقع الاستلام'}
              </MersalText>
            </View>
            <View style={styles.halo}>
              <MapMarker type={isDropoff ? 'dropoff' : 'pickup'} />
            </View>
          </View>
        </View>
      </View>

      <AnimatedEntrance
        delay={120}
        style={[styles.sheet, shadows.overlay, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
      >
        <View style={styles.handle} />
        <View style={styles.selectedBanner}>
          <MersalIcon name="location-1" size={16} color={colors.action.primary} />
          <MersalText variant="body" color={colors.text.primary} numberOfLines={1} style={styles.selectedText}>
            {activeLabel}
          </MersalText>
        </View>
        {searchError ? (
          <MersalText variant="caption" color={colors.status.error}>
            {searchError}
          </MersalText>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetsRow}
        >
          {DAMASCUS_AREAS.map((area) => (
            <TouchableOpacity
              key={area.name}
              onPress={() => handleSelectPreset(area)}
              activeOpacity={0.8}
              style={[
                styles.presetChip,
                mapAddress === area.name && !selectedId && !search.trim() && styles.presetChipActive,
              ]}
            >
              <MersalText
                variant="caption"
                color={
                  mapAddress === area.name && !selectedId && !search.trim()
                    ? colors.background.canvas
                    : colors.text.secondary
                }
              >
                {area.name.split('،')[0]}
              </MersalText>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {filtered.length > 0 && (
          <>
            <SectionHeader title="عناوينك المحفوظة" />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.addrList}>
              {filtered.map((addr) => (
                <AddressCard
                  key={addr.id}
                  label={addr.label}
                  details={addr.details}
                  selected={selectedId === addr.id}
                  onPress={() => {
                    setSelectedId(addr.id);
                    setSearch('');
                    setSearchError(null);
                    flyTo(addr.latitude, addr.longitude);
                  }}
                />
              ))}
            </ScrollView>
          </>
        )}

        <MersalButton
          title={isDropoff ? 'تأكيد موقع التسليم' : 'تأكيد موقع الاستلام'}
          loading={searching}
          onPress={handleConfirm}
        />
      </AnimatedEntrance>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.canvas,
  },
  mapWrap: {
    flex: 1,
    position: 'relative',
  },
  overlayLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backBtn: {
    width: sizes.touchMin,
    height: sizes.touchMin,
    borderRadius: radius.md,
    backgroundColor: 'rgba(16, 24, 40, 0.9)',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flex: 1,
    height: sizes.touchMin,
    borderRadius: radius.md,
    backgroundColor: 'rgba(16, 24, 40, 0.9)',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: colors.text.primary,
    ...typography.bodyMedium,
    textAlign: 'right',
  },
  pinCenter: {
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 24,
  },
  hintPill: {
    backgroundColor: 'rgba(16, 24, 40, 0.92)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  halo: {
    width: 84,
    height: 84,
    borderRadius: radius.full,
    backgroundColor: 'rgba(198, 246, 59, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: colors.background.base,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    maxHeight: '55%',
    borderTopWidth: 1,
    borderColor: colors.border.subtle,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border.default,
    alignSelf: 'center',
  },
  selectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.background.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  searchGoBtn: {
    backgroundColor: colors.action.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  recenterBtn: {
    position: 'absolute',
    bottom: spacing.lg,
    end: spacing.lg,
    width: sizes.touchMin,
    height: sizes.touchMin,
    borderRadius: radius.full,
    backgroundColor: 'rgba(16, 24, 40, 0.92)',
    borderWidth: 1,
    borderColor: colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedText: {
    flex: 1,
    textAlign: 'right',
  },
  presetsRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  presetChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.background.surface,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  presetChipActive: {
    backgroundColor: colors.action.primary,
    borderColor: colors.action.primary,
  },
  addrList: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
});
