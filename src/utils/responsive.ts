import { useWindowDimensions } from 'react-native';

export const SMALL_SCREEN_WIDTH = 360;
export const FORM_MAX_WIDTH = 480;

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isSmallScreen = width < SMALL_SCREEN_WIDTH;
  const isTablet = width >= 600;
  const horizontalPadding = isSmallScreen ? 16 : isTablet ? 32 : 20;

  return {
    width,
    height,
    isSmallScreen,
    isTablet,
    horizontalPadding,
    contentMaxWidth: isTablet ? FORM_MAX_WIDTH : undefined,
  };
}
