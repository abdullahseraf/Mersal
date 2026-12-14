import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { FullScreenState, ScreenContainer } from '../../components';

export type CommonStateVariant = 'noInternet' | 'genericError' | 'emptyList';

export interface CommonStateScreenProps {
  variant?: CommonStateVariant;
  onRetry?: () => void;
}

/**
 * S3.1 لا يوجد إنترنت & S3.2 خطأ عام & S3.3 قائمة فاضية
 */
export const CommonStateScreen: React.FC<CommonStateScreenProps> = ({
  variant = 'noInternet',
  onRetry,
}) => {
  const navigation = useNavigation();
  const handlePress = onRetry ?? (() => navigation.goBack());

  if (variant === 'genericError') {
    return (
      <ScreenContainer>
        <FullScreenState
          icon="warning-circle"
          tone="error"
          title="حدث خطأ غير متوقع"
          description="تعذّر إتمام العملية حالياً. يرجى المحاولة مرة أخرى."
          primaryLabel="إعادة المحاولة"
          onPrimaryPress={handlePress}
        />
      </ScreenContainer>
    );
  }

  if (variant === 'emptyList') {
    return (
      <ScreenContainer>
        <FullScreenState
          icon="package"
          tone="info"
          title="القائمة فارغة"
          description="لا توجد عناصر لعرضها هنا حالياً."
          primaryLabel="تحديث"
          onPrimaryPress={handlePress}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <FullScreenState
        icon="warning-circle"
        tone="warning"
        title="لا يوجد اتصال بالإنترنت"
        description="تحقق من اتصالك بالشبكة ثم أعد المحاولة."
        primaryLabel="إعادة المحاولة"
        onPrimaryPress={handlePress}
      />
    </ScreenContainer>
  );
};
