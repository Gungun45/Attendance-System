import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { faceRepository } from '../../services';
import type {
  FaceAnalysisRecord,
  FaceRegisterRequest,
  FaceRegisterResponse,
  FaceVerifyRequest,
  FaceVerifyResponse,
} from '../../types';
import { getErrorMessage } from '../../utils';
import { syncFaceRegistrationStatus } from './authSlice';

export interface FaceState {
  history: FaceAnalysisRecord[];
  lastRegisterResult: FaceRegisterResponse | null;
  lastVerifyResult: FaceVerifyResponse | null;
  loading: boolean;
  error: string | null;
}

const initialState: FaceState = {
  history: [],
  lastRegisterResult: null,
  lastVerifyResult: null,
  loading: false,
  error: null,
};

export const loadFaceHistory = createAsyncThunk<
  FaceAnalysisRecord[],
  string,
  { rejectValue: string }
>('face/loadHistory', async (studentId, { rejectWithValue }) => {
  try {
    return await faceRepository.getHistory(studentId);
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const submitFaceRegistration = createAsyncThunk<
  { response: FaceRegisterResponse; history: FaceAnalysisRecord[] },
  FaceRegisterRequest,
  { rejectValue: string }
>('face/register', async (payload, { dispatch, rejectWithValue }) => {
  try {
    const response = await faceRepository.registerFace(payload);
    dispatch(syncFaceRegistrationStatus(response.status));
    const history = await faceRepository.getHistory(payload.studentId);
    return { response, history };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const submitFaceVerification = createAsyncThunk<
  { response: FaceVerifyResponse; history: FaceAnalysisRecord[] },
  FaceVerifyRequest,
  { rejectValue: string }
>('face/verify', async (payload, { rejectWithValue }) => {
  try {
    const response = await faceRepository.verifyFace(payload);
    const history = await faceRepository.getHistory(payload.studentId);
    return { response, history };
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const faceSlice = createSlice({
  name: 'face',
  initialState,
  reducers: {
    clearFaceError(state) {
      state.error = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loadFaceHistory.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadFaceHistory.fulfilled, (state, action) => {
        state.loading = false;
        state.history = action.payload;
      })
      .addCase(loadFaceHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Could not load face analysis history.';
      })
      .addCase(submitFaceRegistration.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(submitFaceRegistration.fulfilled, (state, action) => {
        state.loading = false;
        state.lastRegisterResult = action.payload.response;
        state.history = action.payload.history;
      })
      .addCase(submitFaceRegistration.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Face registration failed.';
      })
      .addCase(submitFaceVerification.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(submitFaceVerification.fulfilled, (state, action) => {
        state.loading = false;
        state.lastVerifyResult = action.payload.response;
        state.history = action.payload.history;
      })
      .addCase(submitFaceVerification.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Face verification failed.';
      });
  },
});

export const { clearFaceError } = faceSlice.actions;
export const faceReducer = faceSlice.reducer;
