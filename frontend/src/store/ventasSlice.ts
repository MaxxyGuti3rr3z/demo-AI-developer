import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { api, toApiErrorInfo } from '../api/client';
import type { ApiErrorInfo, Ventas } from '../api/types';

type EstadoCarga = 'idle' | 'cargando' | 'error';

interface VentasState {
  datos: Ventas | null;
  estado: EstadoCarga;
  error: string | null;
}

const initialState: VentasState = {
  datos: null,
  estado: 'idle',
  error: null,
};

export const cargarVentas = createAsyncThunk<Ventas, string, { rejectValue: ApiErrorInfo }>(
  'ventas/cargar',
  async (token, { rejectWithValue }) => {
    try {
      return await api.obtenerVentas(token);
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorInfo(error));
    }
  },
);

const ventasSlice = createSlice({
  name: 'ventas',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(cargarVentas.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(cargarVentas.fulfilled, (state, action) => {
        state.estado = 'idle';
        state.datos = action.payload;
      })
      .addCase(cargarVentas.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload?.mensaje ?? 'No se pudieron cargar las ventas.';
      });
  },
});

export default ventasSlice.reducer;
