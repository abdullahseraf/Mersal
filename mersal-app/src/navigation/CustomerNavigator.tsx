import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CustomerStackParamList, CustomerTabParamList } from '../types';
import { ROUTES } from '../constants/routes';
import {
  CustomerHomeScreen,
  CreateOrderRouteScreen,
  SelectLocationMapScreen,
  CreateOrderItemScreen,
  CreateOrderConfirmScreen,
  SearchingCourierScreen,
  NoCourierFoundScreen,
  TrackOrderScreen,
  CancelOrderScreen,
  CompleteAndRateScreen,
  ReportIssueScreen,
  MyOrdersScreen,
  SavedAddressesScreen,
  AddEditAddressScreen,
  FavoriteCouriersScreen,
  CourierProfileScreen,
  ProfileScreen,
  EditProfileScreen,
  NotificationsScreen,
  SettingsScreen,
  HelpCenterScreen,
  SubmitComplaintScreen,
  LegalScreen,
  CourierJoinScreen,
  CourierRegistrationScreen,
  CourierRegistrationStatusScreen,
} from '../screens';
import { MersalBottomNav, BottomNavTabConfig } from '../components';
import { useOrders } from '../hooks';

const Tab = createBottomTabNavigator<CustomerTabParamList>();
const Stack = createNativeStackNavigator<CustomerStackParamList>();

const CustomerTabs: React.FC = () => {
  const { activeOrder } = useOrders();
  const tabConfig: Record<string, BottomNavTabConfig> = {
    [ROUTES.C1_HOME]: { icon: 'home-1', label: 'الرئيسية' },
    [ROUTES.C4_MY_ORDERS]: {
      icon: 'package',
      label: 'طلباتي',
      badge: Boolean(activeOrder),
    },
    [ROUTES.S5_SETTINGS]: { icon: 'settings', label: 'الإعدادات' },
  };

  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <MersalBottomNav {...props} tabConfig={tabConfig} />}
    >
      <Tab.Screen name={ROUTES.C1_HOME} component={CustomerHomeScreen} />
      <Tab.Screen name={ROUTES.C4_MY_ORDERS} component={MyOrdersScreen} />
      <Tab.Screen name={ROUTES.S5_SETTINGS} component={SettingsScreen} />
    </Tab.Navigator>
  );
};

export const CustomerNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        animationDuration: 480,
      }}
    >
      <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
      <Stack.Screen name={ROUTES.D1_JOIN_COURIER} component={CourierJoinScreen as any} />
      <Stack.Screen name={ROUTES.D1_PERSONAL_INFO} component={CourierRegistrationScreen as any} />
      <Stack.Screen name={ROUTES.D1_UNDER_REVIEW} component={CourierRegistrationStatusScreen as any} />
      <Stack.Screen name={ROUTES.D1_REJECTED} component={CourierRegistrationStatusScreen as any} />
      <Stack.Screen name={ROUTES.C1_FAVORITE_COURIERS} component={FavoriteCouriersScreen} />
      <Stack.Screen name={ROUTES.C1_COURIER_PROFILE} component={CourierProfileScreen} />
      <Stack.Screen name={ROUTES.C2_ROUTE} component={CreateOrderRouteScreen} />
      <Stack.Screen name={ROUTES.C2_PICKUP_MAP} component={SelectLocationMapScreen} />
      <Stack.Screen name={ROUTES.C2_DROPOFF_MAP} component={SelectLocationMapScreen} />
      <Stack.Screen name={ROUTES.C2_ITEM_DETAILS} component={CreateOrderItemScreen} />
      <Stack.Screen name={ROUTES.C2_PRICE_CONFIRM} component={CreateOrderConfirmScreen} />
      <Stack.Screen name={ROUTES.C3_SEARCHING_COURIER} component={SearchingCourierScreen} />
      <Stack.Screen name={ROUTES.C3_NO_COURIER_FOUND} component={NoCourierFoundScreen} />
      <Stack.Screen name={ROUTES.C3_TRACK_ORDER} component={TrackOrderScreen} />
      <Stack.Screen name={ROUTES.C3_CANCEL_ORDER} component={CancelOrderScreen} />
      <Stack.Screen name={ROUTES.C3_COMPLETE_AND_RATE} component={CompleteAndRateScreen} />
      <Stack.Screen name={ROUTES.C3_REPORT_ISSUE} component={ReportIssueScreen} />
      <Stack.Screen name={ROUTES.C4_SAVED_ADDRESSES} component={SavedAddressesScreen} />
      <Stack.Screen name={ROUTES.C4_ADD_EDIT_ADDRESS} component={AddEditAddressScreen} />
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