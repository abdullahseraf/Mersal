import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  View,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {
  AnimatedEntrance,
  AppHeader,
  Avatar,
  MersalButton,
  MersalInput,
  MersalPhoneInput,
  MersalText,
  ScreenContainer,
} from '../../components';
import { useApp } from '../../hooks';
import { colors, spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { errorMessage } from '../../services/api';
import { isValidLettersOnlyName, stripNonLetters } from '../../utils/validation';

/**
 * S4.2 تعديل الملف الشخصي — Name (letters only) + Profile Avatar upload
 */
export const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useApp();

  const [name, setName] = useState(user?.name ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user?.avatarUrl);
  const [saving, setSaving] = useState(false);

  // The phone number is the login identity: changing it requires re-verification (not available yet).
  const phone = user?.phone?.replace('+963', '').trim() ?? '';
  const nameChanged = name.trim() !== (user?.name ?? '');
  const avatarChanged = avatarUrl !== user?.avatarUrl;
  const canSave = isValidLettersOnlyName(name) && (nameChanged || avatarChanged);

  const pickAvatar = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('تنبيه', 'يرجى السماح بالوصول إلى الصور لاختيار الصورة الشخصية.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.35,
        base64: true,
      });
      if (!res.canceled && res.assets[0]) {
        const asset = res.assets[0];
        const dataUri = asset.base64
          ? `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;
        haptics.selection();
        setAvatarUrl(dataUri);
      }
    } catch {
      Alert.alert('خطأ', 'تعذّر فتح معرض الصور');
    }
  };

  const handleSave = async () => {
    if (!isValidLettersOnlyName(name)) {
      Alert.alert('تنبيه', 'يُسمح بإدخال الأحرف فقط في الاسم بدون أرقام أو رموز');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        ...(nameChanged ? { name: name.trim() } : {}),
        ...(avatarChanged ? { avatarUrl: avatarUrl ?? null } : {}),
      });
      haptics.success();
      navigation.goBack();
    } catch (err) {
      Alert.alert('تعذّر الحفظ', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <AppHeader title="تعديل الملف الشخصي" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <AnimatedEntrance delay={20} style={styles.avatarWrap}>
            <TouchableOpacity onPress={pickAvatar} activeOpacity={0.85} style={styles.avatarBtn}>
              <Avatar name={name} uri={avatarUrl} size="L" />
              <MersalText variant="caption" color={colors.action.primary}>
                {avatarUrl ? 'تغيير الصورة الشخصية' : 'إضافة صورة شخصية'}
              </MersalText>
            </TouchableOpacity>
          </AnimatedEntrance>

          <AnimatedEntrance delay={70}>
            <MersalInput
              label="الاسم الكامل"
              placeholder="أدخل اسمك (أحرف فقط)"
              value={name}
              onChangeText={(t) => setName(stripNonLetters(t))}
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={120}>
            <MersalPhoneInput
              value={phone}
              onChangeText={() => {}}
              editable={false}
              helperText="لا يمكن تغيير رقم الجوال حالياً"
            />
          </AnimatedEntrance>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <MersalButton
            title="حفظ التغييرات"
            disabled={!canSave}
            loading={saving}
            onPress={handleSave}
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  avatarWrap: {
    alignItems: 'center',
  },
  avatarBtn: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
