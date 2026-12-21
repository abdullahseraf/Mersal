import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CourierStackParamList, CourierTabParamList } from '../types';
import { ROUTES } from '../constants/routes';
import { mersalApi } from '../services/api';
import {
  CourierHomeScreen,
  CourierSubscriptionScreen,
  CourierConfirmDeliveryScreen,
  CourierHistoryScreen,
  CourierOrderDetailsScreen,
  CourierEarningsScreen,
  CourierVehicleScreen,
  CourierCoverageScreen,
  CourierJoinScreen,
  CourierRegistrationScreen,
  CourierRegistrationStatusScreen,
  DeliveryFailedScreen,
  ProfileScreen,
  EditProfileScreen,
  NotificationsScreen,
  SettingsScreen,
  HelpCenterScreen,
  SubmitComplaintScreen,
  LegalScreen,
} from '../screens';
import { MersalBottomNav, BottomNavTabConfig } from '../components';

const Tab = createBottomTabNavigator<CourierTabParamList>();
const Stack = createNativeStackNavigator<CourierStackParamList>();

const CourierTabs: React.FC = () => {
  const [hasActiveOrder, setHasActiveOrder] = useState(false);

  useEffect(() => {
    let active = true;
    const check = () => {
      mersalApi.orders
        .list()
        .then((res) => {
          if (!active) return;
          setHasActiveOrder(
            res.orders.some((o) => ['accepted', 'picked_up', 'in_transit'].includes(o.status))
          );
        })
        .catch(() => {});
    };
    check();
    const id = setInterval(check, 20000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const tabConfig: Record<string, BottomNavTabConfig> = {
    [ROUTES.D3_HOME]: { icon: 'home-1', label: 'الرئيسية', badge: hasActiveOrder },
    [ROUTES.D4_ORDER_HISTORY]: { icon: 'document-clean', label: 'السجل' },
    [ROUTES.D4_EARNINGS]: { icon: 'wallet', label: 'الأرباح' },
    [ROUTES.S5_SETTINGS]: { icon: 'settings', label: 'الإعدادات' },
  };

  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <MersalBottomNav {...props} tabConfig={tabConfig} />}
    >
      <Tab.Screen name={ROUTES.D3_HOME} component={CourierHomeScreen} />
      <Tab.Screen name={ROUTES.D4_ORDER_HISTORY} component={CourierHistoryScreen} />
      <Tab.Screen name={ROUTES.D4_EARNINGS} component={CourierEarningsScreen} />
      <Tab.Screen name={ROUTES.S5_SETTINGS} component={SettingsScreen} />
    </Tab.Navigator>
  );
};

export const CourierNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        animationDuration: 480,
      }}
    >
      <Stack.Screen name="CourierTabs" component={CourierTabs} />
      <Stack.Screen name={ROUTES.D1_JOIN_COURIER} component={CourierJoinScreen} />
      <Stack.Screen name={ROUTES.D1_PERSONAL_INFO} component={CourierRegistrationScreen} />
      <Stack.Screen name={ROUTES.D1_UNDER_REVIEW} component={CourierRegistrationStatusScreen} />
      <Stack.Screen name={ROUTES.D1_REJECTED} component={CourierRegistrationStatusScreen} />
      <Stack.Screen name={ROUTES.D2_SUBSCRIPTION_STATUS} component={CourierSubscriptionScreen} />
      <Stack.Screen name={ROUTES.D3_CONFIRM_DELIVERY} component={CourierConfirmDeliveryScreen} />
      <Stack.Screen name={ROUTES.D3_DELIVERY_FAILED} component={DeliveryFailedScreen} />
      <Stack.Screen name={ROUTES.D4_ORDER_DETAILS} component={CourierOrderDetailsScreen} />
      <Stack.Screen name={ROUTES.D5_VEHICLE_INFO} component={CourierVehicleScreen} />
      <Stack.Screen name={ROUTES.D5_COVERAGE_AREA} component={CourierCoverageScreen} />
      <Stack.Screen name={ROUTES.S5_NOTIFICATIONS} component={NotificationsScreen} />
      <Stack.Screen name={ROUTES.S4_PROFILE} component={ProfileScreen} />
      <Stack.Screen name={ROUTES.S4_EDIT_PROFILE} component={EditProfileScreen} />
      <Stack.Screen name={ROUTES.S6_HELP_CENTER} component={HelpCenterScreen} />
      <Stack.Screen name={ROUTES.S6_SUBMIT_COMPLAINT} component={SubmitComplaintScreen} />
      <Stack.Screen name={ROUTES.S7_ABOUT_AND_TERMS} component={LegalScreen} />
      <Stack.Screen name={ROUTES.S7_PROHIBITED_ITEMS} component={LegalScreen} />
    </Stack.Navigator>
  );
};
