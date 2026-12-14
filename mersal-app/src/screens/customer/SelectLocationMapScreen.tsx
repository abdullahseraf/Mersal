import React, { useState } from 'react';
import {
  View,
  ImageBackground,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
} from 'react-native';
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
import { ROUTES } from '../../constants/routes';
import { images } from '../../assets/images';
import { colors, radius, shadows, sizes, spacing, typography } from '../../theme';

/**
 * C2.2 تحديد الموقع على الخريطة & C2.2 ب تحديد موقع التسليم — Live OrderContext
 */
export const SelectLocationMapScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const insets = useSafeAreaInsets();
  const isDropoff = route.name === ROUTES.C2_DROPOFF_MAP;

  const { savedAddresses, draft, updateDraft } = useOrders();
  const currentValue = isDropoff ? draft.dropoffAddress : draft.pickupAddress;

  // Preselect only when the current value is exactly a saved address; otherwise the typed text is used.
  const [selectedId, setSelectedId] = useState<string | undefined>(
    () => savedAddresses.find((a) => a.details === currentValue)?.id
  );
  const [search, setSearch] = useState('');

  const filtered = savedAddresses.filter(
    (a) => a.label.includes(search) || a.details.includes(search) || a.area.includes(search)
  );

  const handleConfirm = () => {
    const chosen = savedAddresses.find((a) => a.id === selectedId);
    const value = chosen ? chosen.details : search.trim() || currentValue;
    if (isDropoff) {
      updateDraft({ dropoffAddress: value });
    } else {
      updateDraft({ pickupAddress: value });
    }
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ImageBackground source={images.cityMapBg} resizeMode="cover" style={styles.mapBg}>
        <View style={styles.mapTint}>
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
                placeholder="ابحث عن عنوان أو حي في دمشق..."
                placeholderTextColor={colors.text.secondary}
                style={styles.searchInput}
              />
            </View>
          </AnimatedEntrance>

          <AnimatedEntrance delay={80} style={styles.pinCenter}>
            <View style={styles.hintPill}>
              <MersalText variant="caption" color={colors.text.primary}>
                {isDropoff ? 'حرّك الخريطة لتحديد موقع التسليم' : 'حرّك الخريطة لتحديد موقع الاستلام'}
              </MersalText>
            </View>
            <View style={styles.halo}>
              <MapMarker type={isDropoff ? 'dropoff' : 'pickup'} />
            </View>
          </AnimatedEntrance>
        </View>
      </ImageBackground>

      <AnimatedEntrance
        delay={120}
        style={[styles.sheet, shadows.overlay, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
      >
        <View style={styles.handle} />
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
              }}
            />
          ))}
        </ScrollView>
        <MersalButton
          title={isDropoff ? 'تأكيد موقع التسليم' : 'تأكيد موقع الاستلام'}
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
  mapBg: {
    flex: 1,
  },
  mapTint: {
    flex: 1,
    backgroundColor: 'rgba(11, 18, 31, 0.38)',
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
    marginBottom: 80,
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
  addrList: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
});
