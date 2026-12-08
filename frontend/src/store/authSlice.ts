import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { api, toApiErrorInfo } from '../api/client';
import type { ApiErrorInfo, LoginRequest, LoginResponse, Rol } from '../api/types';

interface AuthState {
  token: string | null;
  rol: Rol | null;
  estado: 'idle' | 'cargando' | 'error';
  error: string | null;
}

const initialState: AuthState = {
  token: null,
  rol: null,
  estado: 'idle',
  error: null,
};

export const login = createAsyncThunk<LoginResponse, LoginRequest, { rejectValue: ApiErrorInfo }>(
  'auth/login',
  async (input, { rejectWithValue }) => {
    try {
      return await api.login(input);
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorInfo(error));
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.token = null;
      state.rol = null;
      state.estado = 'idle';
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.estado = 'idle';
        state.token = action.payload.token;
        state.rol = action.payload.rol;
      })
      .addCase(login.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload?.mensaje ?? 'No se pudo iniciar sesión.';
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
