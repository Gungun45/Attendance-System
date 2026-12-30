import { configureStore } from '@reduxjs/toolkit';
import { setAuthTokenGetter } from '../services';
import { attendanceReducer } from './slices/attendanceSlice';
import { authReducer } from './slices/authSlice';
import { faceReducer } from './slices/faceSlice';
import { settingsReducer } from './slices/settingsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    face: faceReducer,
    attendance: attendanceReducer,
    settings: settingsReducer,
  },
});

setAuthTokenGetter(() => store.getState().auth.session?.token ?? null);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
