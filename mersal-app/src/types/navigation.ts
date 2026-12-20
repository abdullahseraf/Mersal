import { ROUTES } from '../constants/routes';

export type AuthStackParamList = {
  [ROUTES.S1_SPLASH]: undefined;
  [ROUTES.S1_INTRO]: undefined;
  [ROUTES.S1_PERMISSIONS]: undefined;
  [ROUTES.S2_PHONE_LOGIN]: undefined;
  [ROUTES.S2_UNREGISTERED_PHONE]: { phone: string };
  [ROUTES.S2_OTP]: {
    phone: string;
    name?: string;
    avatarUrl?: string;
    mode?: 'login' | 'register';
  };
  [ROUTES.S2_COMPLETE_PROFILE]: { phone: string };
};

export type CustomerTabParamList = {
  [ROUTES.C1_HOME]: undefined;
  [ROUTES.C4_MY_ORDERS]: undefined;
  [ROUTES.S5_SETTINGS]: undefined;
};

export type CustomerStackParamList = {
  CustomerTabs: undefined;
  [ROUTES.D1_JOIN_COURIER]: undefined;
  [ROUTES.D1_PERSONAL_INFO]: undefined;
  [ROUTES.D1_UNDER_REVIEW]: undefined;
  [ROUTES.D1_REJECTED]: undefined;
  [ROUTES.C1_FAVORITE_COURIERS]: undefined;
  [ROUTES.C1_COURIER_PROFILE]: { courierId: string };
  [ROUTES.C2_ROUTE]: undefined;
  [ROUTES.C2_PICKUP_MAP]: undefined;
  [ROUTES.C2_DROPOFF_MAP]: undefined;
  [ROUTES.C2_ITEM_DETAILS]: undefined;
  [ROUTES.C2_PRICE_CONFIRM]: undefined;
  [ROUTES.C3_SEARCHING_COURIER]: { orderId: string };
  [ROUTES.C3_NO_COURIER_FOUND]: { orderId: string };
  [ROUTES.C3_TRACK_ORDER]: { orderId: string };
  [ROUTES.C3_CANCEL_ORDER]: { orderId: string };
  [ROUTES.C3_COMPLETE_AND_RATE]: { orderId: string };
  [ROUTES.C3_REPORT_ISSUE]: { orderId: string };
  [ROUTES.C4_SAVED_ADDRESSES]: undefined;
  [ROUTES.C4_ADD_EDIT_ADDRESS]: { addressId?: string };
  [ROUTES.S4_EDIT_PROFILE]: undefined;
  [ROUTES.S4_PROFILE]: undefined;
  [ROUTES.S5_NOTIFICATIONS]: undefined;
  [ROUTES.S6_HELP_CENTER]: undefined;
  [ROUTES.S6_SUBMIT_COMPLAINT]: undefined;
  [ROUTES.S7_ABOUT_AND_TERMS]: undefined;
  [ROUTES.S7_PROHIBITED_ITEMS]: undefined;
};

export type CourierTabParamList = {
  [ROUTES.D3_HOME]: undefined;
  [ROUTES.D4_ORDER_HISTORY]: undefined;
  [ROUTES.D4_EARNINGS]: undefined;
  [ROUTES.S5_SETTINGS]: undefined;
};

export type CourierStackParamList = {
  CourierTabs: undefined;
  [ROUTES.D1_JOIN_COURIER]: undefined;
  [ROUTES.D1_PERSONAL_INFO]: undefined;
  [ROUTES.D1_VEHICLE_DETAILS]: undefined;
  [ROUTES.D1_UPLOAD_DOCUMENTS]: undefined;
  [ROUTES.D1_REVIEW_REGISTRATION]: undefined;
  [ROUTES.D1_UNDER_REVIEW]: undefined;
  [ROUTES.D1_REJECTED]: undefined;
  [ROUTES.D2_SUBSCRIPTION_STATUS]: undefined;
  [ROUTES.D3_CONFIRM_DELIVERY]: { orderId: string };
  [ROUTES.D3_DELIVERY_COMPLETED]: { orderId: string };
  [ROUTES.D3_CANCEL_ORDER]: { orderId: string };
  [ROUTES.D3_REPORT_ISSUE]: { orderId: string };
  [ROUTES.D3_DELIVERY_FAILED]: { orderId: string };
  [ROUTES.D4_ORDER_DETAILS]: { orderId: string };
  [ROUTES.D4_RATINGS]: undefined;
  [ROUTES.D5_VEHICLE_INFO]: undefined;
  [ROUTES.D5_DOCUMENTS]: undefined;
  [ROUTES.D5_COVERAGE_AREA]: undefined;
  [ROUTES.S4_EDIT_PROFILE]: undefined;
  [ROUTES.S4_PROFILE]: undefined;
  [ROUTES.S5_NOTIFICATIONS]: undefined;
  [ROUTES.S6_HELP_CENTER]: undefined;
  [ROUTES.S6_SUBMIT_COMPLAINT]: undefined;
  [ROUTES.S7_ABOUT_AND_TERMS]: undefined;
  [ROUTES.S7_PROHIBITED_ITEMS]: undefined;
};