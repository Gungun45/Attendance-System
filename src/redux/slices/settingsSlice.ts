import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { appDataStorage } from '../../services';
import type { AppSettings } from '../../types';

export interface SettingsState extends AppSettings {
  hasSeenOnboarding: boolean;
}

const initialState: SettingsState = {
  notificationsEnabled: true,
  locationAccessEnabled: true,
  themeMode: 'light',
  hasSeenOnboarding: false,
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    hydrateSettings(state) {
      const saved = appDataStorage.getSettings();
      state.notificationsEnabled = saved.notificationsEnabled;
      state.locationAccessEnabled = saved.locationAccessEnabled;
      state.themeMode = saved.themeMode;
      state.hasSeenOnboarding = appDataStorage.hasSeenOnboarding();
    },
    setNotificationsEnabled(state, action: PayloadAction<boolean>) {
      state.notificationsEnabled = action.payload;
      appDataStorage.saveSettings({
        notificationsEnabled: state.notificationsEnabled,
        locationAccessEnabled: state.locationAccessEnabled,
        themeMode: state.themeMode,
      });
    },
    setLocationAccessEnabled(state, action: PayloadAction<boolean>) {
      state.locationAccessEnabled = action.payload;
      appDataStorage.saveSettings({
        notificationsEnabled: state.notificationsEnabled,
        locationAccessEnabled: state.locationAccessEnabled,
        themeMode: state.themeMode,
      });
    },
    completeOnboarding(state) {
      state.hasSeenOnboarding = true;
      appDataStorage.setHasSeenOnboarding(true);
    },
  },
});

export const {
  hydrateSettings,
  setNotificationsEnabled,
  setLocationAccessEnabled,
  completeOnboarding,
} = settingsSlice.actions;
export const settingsReducer = settingsSlice.reducer;
