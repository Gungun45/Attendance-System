import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { authRepository } from '../../services';
import { updateSupabaseStudentProfile } from '../../services/supabase/supabaseAuthRepository';
import type {
  AuthSession,
  FaceRegistrationStatus,
  FieldErrors,
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  RegistrationFaceScanSnapshot,
  StudentProfile,
  UpdateProfileRequest,
} from '../../types';
import { AppError, getErrorMessage, getFieldErrors } from '../../utils';

export type AuthStatus =
  | 'idle'
  | 'restoring'
  | 'loading'
  | 'authenticated'
  | 'unauthenticated';

interface AuthRejectionPayload {
  message: string;
  fieldErrors: FieldErrors;
  code?: string;
}

export interface AuthState {
  session: AuthSession | null;
  student: StudentProfile | null;
  status: AuthStatus;
  isInitialized: boolean;
  error: string | null;
  fieldErrors: FieldErrors;
  passwordResetMessage: string | null;
  pendingRegistrationFaceScan: RegistrationFaceScanSnapshot | null;
}

const initialState: AuthState = {
  session: null,
  student: null,
  status: 'idle',
  isInitialized: false,
  error: null,
  fieldErrors: {},
  passwordResetMessage: null,
  pendingRegistrationFaceScan: null,
};

function toRejection(error: unknown): AuthRejectionPayload {
  return {
    message: getErrorMessage(error),
    fieldErrors: getFieldErrors(error),
    code: error instanceof AppError ? error.code : undefined,
  };
}

export const bootstrapAuth = createAsyncThunk<
  LoginResponse | null,
  void,
  { rejectValue: AuthRejectionPayload }
>('auth/bootstrap', async (_, { rejectWithValue }) => {
  try {
    return await authRepository.restoreSession();
  } catch (error) {
    return rejectWithValue(toRejection(error));
  }
});

export const loginStudent = createAsyncThunk<
  LoginResponse,
  LoginRequest,
  { rejectValue: AuthRejectionPayload }
>('auth/login', async (payload, { rejectWithValue }) => {
  try {
    return await authRepository.login(payload);
  } catch (error) {
    return rejectWithValue(toRejection(error));
  }
});

export const registerStudent = createAsyncThunk<
  RegisterResponse,
  RegisterRequest,
  { rejectValue: AuthRejectionPayload }
>('auth/register', async (payload, { rejectWithValue }) => {
  try {
    return await authRepository.register(payload);
  } catch (error) {
    return rejectWithValue(toRejection(error));
  }
});

export const requestPasswordReset = createAsyncThunk<
  string,
  ForgotPasswordRequest,
  { rejectValue: AuthRejectionPayload }
>('auth/forgotPassword', async (payload, { rejectWithValue }) => {
  try {
    const response = await authRepository.requestPasswordReset(payload);
    return response.message;
  } catch (error) {
    return rejectWithValue(toRejection(error));
  }
});

export const logoutStudent = createAsyncThunk<void, void>(
  'auth/logout',
  async () => {
    await authRepository.logout();
  },
);

export const updateProfileDetails = createAsyncThunk<
  StudentProfile,
  UpdateProfileRequest,
  { state: { auth: AuthState }; rejectValue: AuthRejectionPayload }
>('auth/updateProfile', async (payload, { getState, rejectWithValue }) => {
  try {
    const current = getState().auth.student;
    if (!current || current.studentId !== payload.studentId) {
      return rejectWithValue({
        message: 'No active student profile found.',
        fieldErrors: {},
      });
    }
    return await updateSupabaseStudentProfile(current.id, payload);
  } catch (error) {
    return rejectWithValue(toRejection(error));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
      state.fieldErrors = {};
    },
    clearPasswordResetMessage(state) {
      state.passwordResetMessage = null;
    },
    syncFaceRegistrationStatus(
      state,
      action: { payload: FaceRegistrationStatus },
    ) {
      if (state.student) {
        state.student = {
          ...state.student,
          faceRegistrationStatus: action.payload,
        };
      }
    },
    setPendingRegistrationFaceScan(
      state,
      action: { payload: RegistrationFaceScanSnapshot | null },
    ) {
      state.pendingRegistrationFaceScan = action.payload;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(bootstrapAuth.pending, state => {
        state.status = 'restoring';
        state.error = null;
      })
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        state.isInitialized = true;
        if (action.payload) {
          state.session = action.payload.session;
          state.student = action.payload.student;
          state.status = 'authenticated';
        } else {
          state.session = null;
          state.student = null;
          state.status = 'unauthenticated';
        }
      })
      .addCase(bootstrapAuth.rejected, (state, action) => {
        state.isInitialized = true;
        state.session = null;
        state.student = null;
        state.status = 'unauthenticated';
        state.error =
          action.payload?.message ?? 'Could not restore previous session.';
      })
      .addCase(loginStudent.pending, state => {
        state.status = 'loading';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(loginStudent.fulfilled, (state, action) => {
        state.session = action.payload.session;
        state.student = action.payload.student;
        state.status = 'authenticated';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(loginStudent.rejected, (state, action) => {
        state.status = 'unauthenticated';
        state.error = action.payload?.message ?? 'Sign in failed.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(registerStudent.pending, state => {
        state.status = 'loading';
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(registerStudent.fulfilled, (state, action) => {
        state.session = action.payload.session;
        state.student = action.payload.student;
        state.status = 'authenticated';
        state.error = null;
        state.fieldErrors = {};
        state.pendingRegistrationFaceScan = null;
      })
      .addCase(registerStudent.rejected, (state, action) => {
        state.status = 'unauthenticated';
        state.error = action.payload?.message ?? 'Registration failed.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(requestPasswordReset.pending, state => {
        state.status = 'loading';
        state.error = null;
        state.fieldErrors = {};
        state.passwordResetMessage = null;
      })
      .addCase(requestPasswordReset.fulfilled, (state, action) => {
        state.status = 'unauthenticated';
        state.passwordResetMessage = action.payload;
      })
      .addCase(requestPasswordReset.rejected, (state, action) => {
        state.status = 'unauthenticated';
        state.error =
          action.payload?.message ?? 'Could not process password reset.';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(logoutStudent.pending, state => {
        state.status = 'loading';
      })
      .addCase(logoutStudent.fulfilled, state => {
        state.session = null;
        state.student = null;
        state.status = 'unauthenticated';
        state.error = null;
        state.fieldErrors = {};
        state.passwordResetMessage = null;
      })
      .addCase(logoutStudent.rejected, state => {
        state.session = null;
        state.student = null;
        state.status = 'unauthenticated';
      })
      .addCase(updateProfileDetails.fulfilled, (state, action) => {
        state.student = action.payload;
        state.error = null;
      });
  },
});

export const {
  clearAuthError,
  clearPasswordResetMessage,
  syncFaceRegistrationStatus,
  setPendingRegistrationFaceScan,
} = authSlice.actions;
export const authReducer = authSlice.reducer;
