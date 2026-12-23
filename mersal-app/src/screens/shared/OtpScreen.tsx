import React, { useEffect, useState } from 'react';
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
import { AnimatedEntrance, AuthBrandHeader, CodeInput, MersalButton, MersalText } from '../../components';
import { AuthStackParamList } from '../../types';
import { ROUTES } from '../../constants/routes';
import { APP_CONFIG } from '../../constants/app';
import { colors, sizes, spacing } from '../../theme';
import { useApp } from '../../hooks';
import { errorMessage, mersalApi } from '../../services/api';

type Props = NativeStackScreenProps<AuthStackParamList, typeof ROUTES.S2_OTP>;

/**
 * S2.2 رمز التحقق (OTP) — Exact Figma layout
 */
export const OtpScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { phone, name, avatarUrl, mode = 'auto' } = route.params;
  const { signIn } = useApp();
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState('');
  const [seconds, setSeconds] = useState<number>(APP_CONFIG.otpResendSeconds);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [seconds]);

  const handleVerify = async () => {
    if (code.length < APP_CONFIG.otpLength) {
      setError('يرجى إدخال رمز التحقق كاملاً');
      return;
    }
    setError(undefined);
    setVerifying(true);
    try {
      const { token, user } = await mersalApi.auth.verifyOtp(phone, code, {
        name,
        avatarUrl,
        mode,
      });
      // The navigator switches to the app as soon as the user is set.
      await signIn(token, user);
    } catch (err) {
      setError(errorMessage(err));
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError(undefined);
    try {
      await mersalApi.auth.sendOtp(phone, mode);
      setSeconds(APP_CONFIG.otpResendSeconds);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const formattedTime = `00:${String(seconds).padStart(2, '0')}`;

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
            <MersalText variant="h1">رمز التحقق</MersalText>
          </AnimatedEntrance>

          <AnimatedEntrance delay={110}>
            <CodeInput
              value={code}
              onChangeText={(val) => {
                setCode(val);
                if (error) setError(undefined);
              }}
              length={6}
              error={error}
            />
          </AnimatedEntrance>

          <AnimatedEntrance delay={170} style={styles.phoneInfo}>
            <MersalText variant="bodyMedium" color={colors.text.secondary}>
              أدخل الرمز المرسل إلى الرقم{' '}
              <MersalText variant="bodyMedium" color={colors.text.primary} style={styles.phoneLtr}>
                {phone.startsWith('+') ? phone : `+963 ${phone.replace(/^0/, '')}`}
              </MersalText>
            </MersalText>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => navigation.goBack()}
              style={styles.changePhoneBtn}
            >
              <MersalText variant="caption" color={colors.action.primary}>
                تغيير الرقم
              </MersalText>
            </TouchableOpacity>
          </AnimatedEntrance>
        </View>

        <AnimatedEntrance
          delay={220}
          style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}
        >
          <TouchableOpacity
            disabled={seconds > 0}
            onPress={handleResend}
            style={styles.resendWrap}
          >
            <MersalText
              variant="caption"
              color={seconds > 0 ? colors.text.secondary : colors.action.primary}
              align="center"
            >
              {seconds > 0 ? `إعادة الإرسال بعد ${formattedTime}` : 'إعادة إرسال الرمز'}
            </MersalText>
          </TouchableOpacity>

          <MersalButton
            title="تحقق"
            onPress={handleVerify}
            loading={verifying}
            disabled={code.length < APP_CONFIG.otpLength}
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
    gap: spacing.md,
  },
  resendWrap: {
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
  phoneInfo: {
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  phoneLtr: {
    writingDirection: 'ltr',
  },
  changePhoneBtn: {
    paddingVertical: 4,
  },
});
