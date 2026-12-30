import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { appDataStorage, attendanceRepository } from '../../services';
import type {
  AttendanceRecord,
  CampusGeofenceConfig,
  MarkAttendanceRequest,
  VerifyLocationRequest,
  VerifyLocationResponse,
} from '../../types';
import { getErrorMessage } from '../../utils';

export interface AttendanceState {
  records: AttendanceRecord[];
  geofenceConfig: CampusGeofenceConfig;
  lastLocationCheck: VerifyLocationResponse | null;
  loading: boolean;
  error: string | null;
}

const initialState: AttendanceState = {
  records: [],
  geofenceConfig: {
    campusLabel: 'Campus Not Yet Configured (Mock Mode)',
    latitude: null,
    longitude: null,
    permittedRadiusMeters: 150,
    deadlineTimeLocal: '09:30',
    isConfigured: false,
    isMockConfig: true,
  },
  lastLocationCheck: null,
  loading: false,
  error: null,
};

export const loadAttendanceData = createAsyncThunk<
  { records: AttendanceRecord[]; geofenceConfig: CampusGeofenceConfig },
  string,
  { rejectValue: string }
>('attendance/loadData', async (studentId, { rejectWithValue }) => {
  try {
    const [records, geofenceConfig] = await Promise.all([
      attendanceRepository.getHistory(studentId),
      attendanceRepository.getActiveConfig
        ? attendanceRepository.getActiveConfig()
        : Promise.resolve(appDataStorage.getGeofenceConfig()),
    ]);
    return { records, geofenceConfig };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const verifyStudentLocation = createAsyncThunk<
  VerifyLocationResponse,
  VerifyLocationRequest,
  { rejectValue: string }
>('attendance/verifyLocation', async (payload, { rejectWithValue }) => {
  try {
    return await attendanceRepository.verifyLocation(payload);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const markStudentAttendance = createAsyncThunk<
  { record: AttendanceRecord; records: AttendanceRecord[] },
  MarkAttendanceRequest,
  { rejectValue: string }
>('attendance/mark', async (payload, { rejectWithValue }) => {
  try {
    const record = await attendanceRepository.markAttendance(payload);
    const records = await attendanceRepository.getHistory(payload.studentId);
    return { record, records };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    clearAttendanceError(state) {
      state.error = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loadAttendanceData.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadAttendanceData.fulfilled, (state, action) => {
        state.loading = false;
        state.records = action.payload.records;
        state.geofenceConfig = action.payload.geofenceConfig;
      })
      .addCase(loadAttendanceData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Could not load attendance history.';
      })
      .addCase(verifyStudentLocation.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyStudentLocation.fulfilled, (state, action) => {
        state.loading = false;
        state.lastLocationCheck = action.payload;
      })
      .addCase(verifyStudentLocation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Location verification failed.';
      })
      .addCase(markStudentAttendance.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(markStudentAttendance.fulfilled, (state, action) => {
        state.loading = false;
        state.records = action.payload.records;
      })
      .addCase(markStudentAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Could not mark attendance.';
      });
  },
});

export const { clearAttendanceError } = attendanceSlice.actions;
export const attendanceReducer = attendanceSlice.reducer;
