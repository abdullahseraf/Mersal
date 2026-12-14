# خريطة مكونات مرسال (Figma → React Native)

مرجع سريع لربط كل مكون في صفحة `component` في Figma مع المكون المقابل له في `src/components/`.

| مكون Figma | المكون في المشروع | المسار |
|---|---|---|
| `Mersal/Button` | `MersalButton` | `src/components/common/MersalButton.tsx` |
| `Mersal/Icon button` | `MersalIconButton` | `src/components/common/MersalIconButton.tsx` |
| `Mersal/Field/Text` | `MersalInput` | `src/components/common/MersalInput.tsx` |
| `Mersal/Field/Phone` | `MersalPhoneInput` | `src/components/common/MersalPhoneInput.tsx` |
| `Mersal/Field/Textarea` | `MersalTextarea` | `src/components/common/MersalTextarea.tsx` |
| `Mersal/Code input` | `CodeInput` | `src/components/common/CodeInput.tsx` |
| `Mersal/Selection/Checkbox` | `Checkbox` | `src/components/common/Checkbox.tsx` |
| `Mersal/Selection/Radio` | `Radio` | `src/components/common/Radio.tsx` |
| `Mersal/Selection/Switch` | `Switch` | `src/components/common/Switch.tsx` |
| `Mersal/Filter chip` | `FilterChip` | `src/components/common/FilterChip.tsx` |
| `Mersal/Avatar` | `Avatar` | `src/components/common/Avatar.tsx` |
| `Mersal/Rating input` | `RatingInput` | `src/components/common/RatingInput.tsx` |
| `Mersal/Rating display` | `RatingDisplay` | `src/components/common/RatingInput.tsx` |
| `Mersal/Status badge` | `StatusBadge` | `src/components/common/StatusBadge.tsx` |
| `Mersal/App bar` | `AppHeader` | `src/components/layout/AppHeader.tsx` |
| `Mersal/Bottom navigation` | `MersalBottomNav` | `src/components/layout/MersalBottomNav.tsx` |
| `Mersal/Segmented tabs` | `SegmentedTabs` | `src/components/layout/SegmentedTabs.tsx` |
| `Mersal/Stepper` | `Stepper` | `src/components/layout/Stepper.tsx` |
| `Mersal/Section header` | `SectionHeader` | `src/components/layout/SectionHeader.tsx` |
| `Mersal/List row` | `ListRow` | `src/components/layout/ListRow.tsx` |
| `Mersal/Address card` | `AddressCard` | `src/components/cards/AddressCard.tsx` |
| `Mersal/Selection/Role card` | `RoleCard` | `src/components/cards/RoleCard.tsx` |
| `Mersal/Selection/Item type tile` | `ItemTypeTile` | `src/components/cards/ItemTypeTile.tsx` |
| `Mersal/Selection/Size card` | `SizeCard` | `src/components/cards/SizeCard.tsx` |
| `Mersal/Upload/Photo slot` | `PhotoSlot` | `src/components/cards/PhotoSlot.tsx` |
| `Mersal/Upload/Document row` | `DocumentRow` | `src/components/cards/DocumentRow.tsx` |
| `Mersal/Card/Price summary` | `PriceSummaryCard` | `src/components/cards/PriceSummaryCard.tsx` |
| `Mersal/Card/Active order` | `ActiveOrderCard` | `src/components/cards/ActiveOrderCard.tsx` |
| `Mersal/Card/Order item` | `OrderItemCard` | `src/components/cards/OrderItemCard.tsx` |
| `Mersal/Chip/Favorite courier` | `FavoriteCourierChip` | `src/components/cards/FavoriteCourierChip.tsx` |
| `Mersal/Card/Courier info` | `CourierInfoCard` | `src/components/cards/CourierInfoCard.tsx` |
| `Mersal/Card/Delivery code` | `DeliveryCodeCard` | `src/components/cards/DeliveryCodeCard.tsx` |
| `Mersal/Timeline/Order status` | `OrderTimeline` | `src/components/cards/OrderTimeline.tsx` |
| `Mersal/List/Notification item` | `NotificationItem` | `src/components/cards/NotificationItem.tsx` |
| `Mersal/Accordion/FAQ` | `FaqAccordion` | `src/components/cards/FaqAccordion.tsx` |
| `Mersal/Card/Profile header` | `ProfileHeaderCard` | `src/components/cards/ProfileHeaderCard.tsx` |
| `Mersal/Route summary` | `RouteSummary` | `src/components/cards/RouteSummary.tsx` |
| `Mersal/Overlay/Bottom sheet` | `BottomSheet` | `src/components/feedback/BottomSheet.tsx` |
| `Mersal/Overlay/Dialog` | `MersalDialog` | `src/components/feedback/MersalDialog.tsx` |
| `Mersal/Feedback/Toast` | `Toast` | `src/components/feedback/Toast.tsx` |
| `Mersal/Feedback/Banner` | `OfflineBanner` | `src/components/feedback/OfflineBanner.tsx` |
| `Mersal/State/Empty` | `EmptyState` | `src/components/feedback/EmptyState.tsx` |
| `Mersal/State/Full screen` | `FullScreenState` | `src/components/feedback/FullScreenState.tsx` |
| `Mersal/State/Skeleton` | `Skeleton` / `OrderItemSkeleton` | `src/components/feedback/Skeleton.tsx` |
| `Mersal/Matching/Searching` | `SearchingPulse` | `src/components/feedback/SearchingPulse.tsx` |
| `Mersal/Permission/Explainer` | `PermissionExplainer` | `src/components/feedback/PermissionExplainer.tsx` |
| `Mersal/Rating/Reasons` | `RatingReasons` | `src/components/feedback/RatingReasons.tsx` |
| `Mersal/Map/Marker` | `MapMarker` | `src/components/map/MapMarker.tsx` |
| `Mersal/Map/Container` | `MapContainer` | `src/components/map/MapContainer.tsx` |
| `Mersal/Courier/Incoming order card` | `IncomingOrderCard` | `src/components/courier/IncomingOrderCard.tsx` |
| `Mersal/Courier/Online header` | `OnlineHeader` | `src/components/courier/OnlineHeader.tsx` |
| `Mersal/Courier/Stats card` | `CourierStatsCard` | `src/components/courier/CourierStatsCard.tsx` |
| `Mersal/Courier/Action bar` | `CourierActionBar` | `src/components/courier/CourierActionBar.tsx` |
| `Mersal/Courier/Cash and code confirm` | `CashAndCodeConfirm` | `src/components/courier/CashAndCodeConfirm.tsx` |
| `Mersal/Courier/Earnings row` | `EarningsRow` | `src/components/courier/EarningsRow.tsx` |
| `Mersal/Subscription/Status card` | `SubscriptionStatusCard` | `src/components/courier/SubscriptionStatusCard.tsx` |
| `Mersal/Payment/Method option` | `PaymentMethodOption` | `src/components/courier/PaymentMethodOption.tsx` |
| `Mersal/Courier/Registration status card` | `RegistrationStatusCard` | `src/components/courier/RegistrationStatusCard.tsx` |
| `Mersal/Courier/Vehicle card` | `VehicleCard` | `src/components/courier/VehicleCard.tsx` |
