import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppLogo, LoadingIndicator, WaveFooter } from '../../components';
import { colors, spacing, typography } from '../../constants';

export interface SplashScreenProps {
  onReady: () => void;
  onBootstrap: () => Promise<unknown>;
}

const MIN_SPLASH_MS = 850;

export function SplashScreen({ onReady, onBootstrap }: SplashScreenProps) {
  useEffect(() => {
    let isMounted = true;
    const minDelay = new Promise<void>(resolve => {
      setTimeout(resolve, MIN_SPLASH_MS);
    });

    Promise.allSettled([onBootstrap(), minDelay]).then(() => {
      if (isMounted) {
        onReady();
      }
    });

    return () => {
      isMounted = false;
    };
  }, [onBootstrap, onReady]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      <View style={styles.centerContent}>
        <AppLogo size="lg" showTagline />
        <View style={styles.loaderWrap}>
          <LoadingIndicator size="small" color={colors.primary} />
          <Text style={styles.statusText}>Loading your workspace...</Text>
        </View>
      </View>

      <WaveFooter variant="campus" height={175} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    justifyContent: 'space-between',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  loaderWrap: {
    marginTop: spacing.xxl,
    alignItems: 'center',
  },
  statusText: {
    ...typography.small,
    color: colors.textMuted,
    marginTop: -spacing.md,
  },
});
