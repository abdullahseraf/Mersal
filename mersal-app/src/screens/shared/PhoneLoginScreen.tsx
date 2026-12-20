import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AnimatedEntrance, AuthBrandHeader, MersalButton, MersalPhoneInput, MersalText } from '../../components';
import { AuthStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { colors, sizes, spacing } from '../../theme';
import { errorMessage, mersalApi, ApiError } from '../../services/api';

type Props = NativeStackScreenProps<AuthStackParamList, typeof ROUTES.S2_PHONE_LOGIN>;

/**
 * S2.1 تسجيل الدخول بالهاتف (supports S2.1B unregistered phone error state)
 */
export const PhoneLoginScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [unregistered, setUnregistered] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSendCode = async () => {
    const clean = phone.replace(/\D/g, '');
    if (clean.length < 9) {
      setError('أدخل رقم جوال صحيحاً مكوّناً من 9 أرقام على الأقل');
      return;
    }
    setError(undefined);
    setUnregistered(false);
    setSending(true);
    try {
      await mersalApi.auth.sendOtp(clean, 'login');
      navigation.navigate(ROUTES.S2_OTP, { phone: clean, mode: 'login' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setUnregistered(true);
      }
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
            <MersalText variant="h1">مرحباً بعودتك</MersalText>
          </AnimatedEntrance>

          <AnimatedEntrance delay={110}>
            <MersalPhoneInput
              value={phone}
              onChangeText={(t) => {
                setPhone(t);
                if (error) setError(undefined);
              }}
              error={error}
              helperText={!error ? 'سنرسل رمز تحقق إلى رقم جوالك' : undefined}
            />
          </AnimatedEntrance>
        </View>

        <AnimatedEntrance
          delay={180}
          style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.xl) }]}
        >

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate(ROUTES.S2_COMPLETE_PROFILE, { phone })}
            style={styles.registerLink}
          >
            <MersalText variant="bodyMedium" color={colors.text.secondary} align="center">
              ليس لديك حساب؟{' '}
              <MersalText variant="bodyMedium" color={colors.action.primary}>
                إنشاء حساب
              </MersalText>
            </MersalText>
          </TouchableOpacity>

          <MersalButton
            title={unregistered ? 'الانتقال لإنشاء حساب جديد' : 'إرسال الرمز'}
            onPress={
              unregistered
                ? () => navigation.navigate(ROUTES.S2_COMPLETE_PROFILE, { phone })
                : handleSendCode
            }
            loading={sending}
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
    gap: spacing.xl,
  },
  footer: {
    paddingHorizontal: sizes.screenPaddingHorizontal,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  registerLink: {
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
});
