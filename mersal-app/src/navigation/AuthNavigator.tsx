import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../types';
import { ROUTES } from '../constants/routes';
import {
  SplashScreen,
  IntroScreen,
  PermissionsScreen,
  PhoneLoginScreen,
  OtpScreen,
  CompleteProfileScreen,
} from '../screens';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export const AuthNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        animationDuration: 240,
      }}
    >
      <Stack.Screen name={ROUTES.S1_SPLASH} component={SplashScreen} />
      <Stack.Screen name={ROUTES.S1_INTRO} component={IntroScreen} />
      <Stack.Screen name={ROUTES.S1_PERMISSIONS} component={PermissionsScreen} />
      <Stack.Screen name={ROUTES.S2_PHONE_LOGIN} component={PhoneLoginScreen} />
      <Stack.Screen name={ROUTES.S2_OTP} component={OtpScreen} />
      <Stack.Screen name={ROUTES.S2_COMPLETE_PROFILE} component={CompleteProfileScreen} />
    </Stack.Navigator>
  );
};
