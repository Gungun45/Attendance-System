import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../constants';
import { useResponsiveLayout } from '../utils';

export interface ScreenContainerProps {
  children: React.ReactNode;
  header?: React.ReactNode;
  headerBackgroundColor?: string;
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  backgroundColor?: string;
  scrollViewRef?: React.RefObject<ScrollView | null>;
}

export function ScreenContainer({
  children,
  header,
  headerBackgroundColor = colors.white,
  scrollable = true,
  keyboardAvoiding = true,
  contentStyle,
  backgroundColor = colors.background,
  scrollViewRef,
}: ScreenContainerProps) {
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const outerRef = useRef<View>(null);
  const [androidKeyboardOverlap, setAndroidKeyboardOverlap] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android' || !keyboardAvoiding) {
      return;
    }

    const showSubscription = Keyboard.addListener('keyboardDidShow', event => {
      const keyboardHeight = event.endCoordinates?.height ?? 0;
      const keyboardTop = event.endCoordinates?.screenY;

      if (outerRef.current && typeof keyboardTop === 'number') {
        outerRef.current.measureInWindow((_x, y, _width, height) => {
          const containerBottom = y + height;
          const overlap = Math.max(0, containerBottom - keyboardTop);
          // Fallback to full keyboard height only if window measurements fail.
          setAndroidKeyboardOverlap(overlap > 0 ? overlap : 0);
        });
      } else {
        setAndroidKeyboardOverlap(keyboardHeight);
      }
    });

    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setAndroidKeyboardOverlap(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [keyboardAvoiding]);

  const innerContent = (
    <View
      style={[
        styles.inner,
        { paddingHorizontal: horizontalPadding },
        contentMaxWidth ? { maxWidth: contentMaxWidth } : undefined,
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  const body = scrollable ? (
    <ScrollView
      ref={scrollViewRef}
      style={styles.flex}
      contentContainerStyle={[
        styles.scrollContent,
        androidKeyboardOverlap > 0 && {
          paddingBottom: spacing.xxxl + androidKeyboardOverlap + spacing.xl,
        },
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    >
      {innerContent}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.flex,
        androidKeyboardOverlap > 0 && { paddingBottom: androidKeyboardOverlap },
      ]}
    >
      {innerContent}
    </View>
  );

  const topSafeAreaColor = header ? headerBackgroundColor : backgroundColor;

  return (
    <View style={[styles.safeArea, { backgroundColor }]}>
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={{ backgroundColor: topSafeAreaColor }}
      >
        {header}
      </SafeAreaView>

      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={[styles.flex, { backgroundColor }]}
      >
        <View ref={outerRef} collapsable={false} style={styles.flex}>
          {keyboardAvoiding && Platform.OS === 'ios' ? (
            <KeyboardAvoidingView style={styles.flex} behavior="padding">
              {body}
            </KeyboardAvoidingView>
          ) : (
            body
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
  },
});
