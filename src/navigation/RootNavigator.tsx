import React, { useCallback, useState } from 'react';
import { useAuth, useSettings } from '../hooks';
import { SplashScreen } from '../screens';
import { AuthNavigator } from './AuthNavigator';
import { MainTabNavigator } from './MainTabNavigator';

export function RootNavigator() {
  const { isAuthenticated, bootstrap } = useAuth();
  const { hasSeenOnboarding, hydrate } = useSettings();
  const [splashComplete, setSplashComplete] = useState(false);

  const handleBootstrap = useCallback(async () => {
    hydrate();
    await bootstrap();
  }, [bootstrap, hydrate]);

  const handleSplashReady = useCallback(() => {
    setSplashComplete(true);
  }, []);

  if (!splashComplete) {
    return (
      <SplashScreen
        onReady={handleSplashReady}
        onBootstrap={handleBootstrap}
      />
    );
  }

  return isAuthenticated ? (
    <MainTabNavigator />
  ) : (
    <AuthNavigator showOnboarding={!hasSeenOnboarding} />
  );
}
