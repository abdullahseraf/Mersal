import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { navigationTheme } from '../theme';
import { useApp } from '../hooks';
import { AuthNavigator } from './AuthNavigator';
import { CustomerNavigator } from './CustomerNavigator';
import { CourierNavigator } from './CourierNavigator';

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, activeMode } = useApp();

  return (
    <NavigationContainer theme={navigationTheme}>
      {!isAuthenticated ? (
        <AuthNavigator />
      ) : activeMode === 'courier' ? (
        <CourierNavigator />
      ) : (
        <CustomerNavigator />
      )}
    </NavigationContainer>
  );
};
