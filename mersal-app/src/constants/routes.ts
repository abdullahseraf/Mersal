/**
 * Mersal Route Constants
 * Mapped 1-to-1 to the 72 screens in Figma ("الشاشات" page).
 */

export const ROUTES = {
  // S1 · Onboarding
  S1_SPLASH: 'S1_1_Splash',
  S1_INTRO: 'S1_2_Intro',
  S1_PERMISSIONS: 'S1_3_Permissions',

  // S2 · Auth
  S2_PHONE_LOGIN: 'S2_1_PhoneLogin',
  S2_UNREGISTERED_PHONE: 'S2_1B_UnregisteredPhone',
  S2_OTP: 'S2_2_Otp',
  S2_COMPLETE_PROFILE: 'S2_3_CompleteProfile',
  S2_ROLE_PICKER: 'S2_4_RolePicker',

  // S3 · Common States
  S3_NO_INTERNET: 'S3_1_NoInternet',
  S3_GENERIC_ERROR: 'S3_2_GenericError',
  S3_EMPTY_LIST: 'S3_3_EmptyList',

  // S4 · Profile
  S4_PROFILE: 'S4_1_Profile',
  S4_EDIT_PROFILE: 'S4_2_EditProfile',
  S4_PAST_ORDER_DETAILS: 'S4_3_PastOrderDetails',

  // S5 · Notifications & Settings
  S5_NOTIFICATIONS: 'S5_1_Notifications',
  S5_SETTINGS: 'S5_2_Settings',
  S5_LOGOUT_CONFIRM: 'S5_3A_LogoutConfirm',
  S5_DELETE_ACCOUNT_CONFIRM: 'S5_3B_DeleteAccountConfirm',

  // S6 · Support
  S6_HELP_CENTER: 'S6_1_HelpCenter',
  S6_SUBMIT_COMPLAINT: 'S6_2_SubmitComplaint',

  // S7 · Legal
  S7_ABOUT_AND_TERMS: 'S7_1_AboutAndTerms',
  S7_PROHIBITED_ITEMS: 'S7_2_ProhibitedItems',

  // C1 · Customer Home & Favorites
  C1_HOME: 'C1_1_Home',
  C1_FAVORITE_COURIERS: 'C1_2_FavoriteCouriers',
  C1_COURIER_PROFILE: 'C1_3_CourierProfile',

  // C2 · Customer Create Order
  C2_ROUTE: 'C2_1_Route',
  C2_PICKUP_MAP: 'C2_2_PickupMap',
  C2_DROPOFF_MAP: 'C2_2B_DropoffMap',
  C2_ITEM_DETAILS: 'C2_3_ItemDetails',
  C2_PRICE_CONFIRM: 'C2_4_PriceConfirm',

  // C3 · Customer Order Tracking
  C3_SEARCHING_COURIER: 'C3_1_SearchingCourier',
  C3_NO_COURIER_FOUND: 'C3_2_NoCourierFound',
  C3_TRACK_ORDER: 'C3_3_TrackOrder',
  C3_CANCEL_ORDER: 'C3_4_CancelOrder',
  C3_CANCEL_EXPIRED: 'C3_4B_CancelExpired',
  C3_COMPLETE_AND_RATE: 'C3_5_CompleteAndRate',
  C3_LOW_RATING_REASONS: 'C3_5B_LowRatingReasons',
  C3_REPORT_ISSUE: 'C3_6_ReportIssue',
  C3_DELIVERY_FAILED: 'C3_7_DeliveryFailed',
  C3_QUICK_CONTACT: 'C3_8_QuickContact',

  // C4 · Customer Orders & Addresses
  C4_MY_ORDERS: 'C4_1_MyOrders',
  C4_CURRENT_ORDERS: 'C4_1B_CurrentOrders',
  C4_SAVED_ADDRESSES: 'C4_2_SavedAddresses',
  C4_ADD_EDIT_ADDRESS: 'C4_3_AddEditAddress',

  // D1 · Courier Registration
  D1_JOIN_COURIER: 'D1_1_JoinCourier',
  D1_PERSONAL_INFO: 'D1_2_PersonalInfo',
  D1_VEHICLE_DETAILS: 'D1_3_VehicleDetails',
  D1_UPLOAD_DOCUMENTS: 'D1_4_UploadDocuments',
  D1_REVIEW_REGISTRATION: 'D1_5_ReviewRegistration',
  D1_UNDER_REVIEW: 'D1_6_UnderReview',
  D1_REJECTED: 'D1_7_Rejected',

  // D2 · Courier Subscriptions
  D2_SUBSCRIPTION_STATUS: 'D2_1_SubscriptionStatus',

  // D3 · Courier Orders
  D3_HOME: 'D3_1_Home',
  D3_CONFIRM_DELIVERY: 'D3_5_ConfirmDelivery',
  D3_DELIVERY_COMPLETED: 'D3_6_DeliveryCompleted',
  D3_CANCEL_ORDER: 'D3_7_CancelOrder',
  D3_REPORT_ISSUE: 'D3_8_ReportIssue',
  D3_DELIVERY_FAILED: 'D3_9_DeliveryFailed',

  // D4 · Courier History & Earnings
  D4_ORDER_HISTORY: 'D4_1_OrderHistory',
  D4_ORDER_DETAILS: 'D4_1B_OrderDetails',
  D4_EARNINGS: 'D4_2_Earnings',
  D4_RATINGS: 'D4_3_Ratings',

  // D5 · Courier Vehicle & Documents
  D5_VEHICLE_INFO: 'D5_1_VehicleInfo',
  D5_DOCUMENTS: 'D5_2_Documents',
  D5_COVERAGE_AREA: 'D5_3_CoverageArea',
} as const;
