import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import {
  AnimatedEntrance,
  AuthBrandHeader,
  Checkbox,
  MersalButton,
  MersalInput,
  MersalPhoneInput,
  MersalText,
} from '../../components';
import { AuthStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, sizes, spacing } from '../../theme';
import { errorMessage, mersalApi } from '../../services/api';
import { isValidLettersOnlyName, stripNonLetters } from '../../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, typeof ROUTES.S2_COMPLETE_PROFILE>;

/**
 * S2.3 إكمال الحساب (الاسم) — Exact Figma layout
 */
export const CompleteProfileScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState(route.params?.phone ?? '');
  const [agreed, setAgreed] = useState(false);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const nameValid = isValidLettersOnlyName(name);
  const canSubmit = nameValid && phone.replace(/\D/g, '').length >= 9 && agreed;

  const handleSubmit = async () => {
    if (!isValidLettersOnlyName(name)) {
      setError('يرجى إدخال الاسم بالأحرف فقط بدون أرقام أو رموز');
      return;
    }
    const clean = phone.replace(/\D/g, '');
    setError(undefined);
    setSending(true);
    try {
      await mersalApi.auth.sendOtp(clean, 'register');
      navigation.navigate(ROUTES.S2_OTP, {
        phone: clean,
        name: name.trim(),
        mode: 'register',
      });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AuthBrandHeader />

        <View style={styles.body}>
          <AnimatedEntrance delay={40}>
            <MersalText variant="h1">إنشاء حساب</MersalText>
          </AnimatedEntrance>

          <AnimatedEntrance delay={100}>
            <MersalInput
              label="الاسم الكامل"
              placeholder="أدخل اسمك الكامل"
              value={name}
              onChangeText={(t) => setName(stripNonLetters(t))}
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={160}>
            <MersalPhoneInput
              value={phone}
              onChangeText={(t) => {
                setPhone(t);
                if (error) setError(undefined);
              }}
              error={error}
              helperText="سنرسل رمز تحقق إلى رقم جوالك"
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={220}>
            <Checkbox
              checked={agreed}
              onChange={setAgreed}
              label="أوافق على الشروط والأحكام"
            />
          </AnimatedEntrance>
        </View>

        <AnimatedEntrance
          delay={260}
          style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.xl) }]}
        >
          <MersalButton
            title="إنشاء حساب"
            disabled={!canSubmit}
            loading={sending}
            onPress={handleSubmit}
          />
        </AnimatedEntrance>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.canvas,
  },
  scrollContent: {
    flexGrow: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: sizes.screenPaddingHorizontal,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  footer: {
    paddingHorizontal: sizes.screenPaddingHorizontal,
    paddingTop: spacing.md,
  },
});
