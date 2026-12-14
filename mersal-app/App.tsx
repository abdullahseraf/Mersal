import React, { useEffect } from 'react';
import { I18nManager } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
  Cairo_800ExtraBold,
} from '@expo-google-fonts/cairo';
import { Almarai_400Regular, Almarai_800ExtraBold } from '@expo-google-fonts/almarai';
import { Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat';
import { AppProvider, useApp } from './src/context/AppContext';
import { OrderProvider } from './src/context/OrderContext';
import { RootNavigator } from './src/navigation';

SplashScreen.preventAutoHideAsync();

if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_800ExtraBold,
    Almarai_400Regular,
    Almarai_800ExtraBold,
    Montserrat_800ExtraBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppProvider>
        <OrderProvider>
          <Shell />
        </OrderProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

/** Keeps the native splash up until the saved session has been restored. */
function Shell() {
  const { isBootstrapping } = useApp();

  useEffect(() => {
    if (!isBootstrapping) {
      SplashScreen.hideAsync();
    }
  }, [isBootstrapping]);

  if (isBootstrapping) {
    return null;
  }
  return <RootNavigator />;
}
