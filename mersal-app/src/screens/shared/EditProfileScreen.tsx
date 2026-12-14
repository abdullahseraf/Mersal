import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnimatedEntrance,
  AppHeader,
  Avatar,
  MersalButton,
  MersalInput,
  MersalPhoneInput,
  ScreenContainer,
} from '../../components';
import { useApp } from '../../hooks';
import { spacing } from '../../theme';
import { haptics } from '../../utils/haptics';
import { errorMessage } from '../../services/api';

/**
 * S4.2 تعديل الملف الشخصي
 */
export const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { user, updateName } = useApp();

  const [name, setName] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);

  // The phone number is the login identity: changing it requires re-verification (not available yet).
  const phone = user?.phone?.replace('+963', '').trim() ?? '';
  const canSave = name.trim().length >= 2 && name.trim() !== user?.name;

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateName(name.trim());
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
            <Avatar name={name} size="L" />
          </AnimatedEntrance>

          <AnimatedEntrance delay={70}>
            <MersalInput
              label="الاسم الكامل"
              placeholder="أدخل اسمك"
              value={name}
              onChangeText={setName}
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={120}>
            <MersalPhoneInput value={phone} onChangeText={() => {}} editable={false} helperText="لا يمكن تغيير رقم الجوال حالياً" />
          </AnimatedEntrance>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <MersalButton title="حفظ التغييرات" disabled={!canSave} loading={saving} onPress={handleSave} />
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
    paddingVertical: spacing.sm,
  },
  footer: {
    paddingTop: spacing.sm,
  },
});
