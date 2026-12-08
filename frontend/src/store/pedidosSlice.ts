import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { api, toApiErrorInfo } from '../api/client';
import type { ApiErrorInfo, Pedido, PedidoEstadoInput } from '../api/types';

type EstadoCarga = 'idle' | 'cargando' | 'error';

interface PedidosState {
  items: Pedido[];
  estado: EstadoCarga;
  error: string | null;
  actualizandoId: number | null;
  errorCambio: ApiErrorInfo | null;
}

const initialState: PedidosState = {
  items: [],
  estado: 'idle',
  error: null,
  actualizandoId: null,
  errorCambio: null,
};

export const cargarPedidos = createAsyncThunk<Pedido[], string, { rejectValue: ApiErrorInfo }>(
  'pedidos/cargar',
  async (token, { rejectWithValue }) => {
    try {
      return await api.listarPedidos(token);
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorInfo(error));
    }
  },
);

export const cambiarEstado = createAsyncThunk<
  Pedido,
  { token: string; id: number; estado: PedidoEstadoInput },
  { rejectValue: ApiErrorInfo }
>('pedidos/cambiarEstado', async ({ token, id, estado }, { rejectWithValue }) => {
  try {
    return await api.cambiarEstadoPedido(token, id, estado);
  } catch (error: unknown) {
    return rejectWithValue(toApiErrorInfo(error));
  }
});

const pedidosSlice = createSlice({
  name: 'pedidos',
  initialState,
  reducers: {
    limpiarErrorCambio(state) {
      state.errorCambio = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(cargarPedidos.pending, (state) => {
        state.estado = 'cargando';
        state.error = null;
      })
      .addCase(cargarPedidos.fulfilled, (state, action) => {
        state.estado = 'idle';
        state.items = action.payload;
      })
      .addCase(cargarPedidos.rejected, (state, action) => {
        state.estado = 'error';
        state.error = action.payload?.mensaje ?? 'No se pudieron cargar los pedidos.';
      })
      .addCase(cambiarEstado.pending, (state, action) => {
        state.actualizandoId = action.meta.arg.id;
        state.errorCambio = null;
      })
      .addCase(cambiarEstado.fulfilled, (state, action) => {
        state.actualizandoId = null;
        const indice = state.items.findIndex((pedido) => pedido.id === action.payload.id);
        if (indice !== -1) {
          state.items[indice] = action.payload;
        }
      })
      .addCase(cambiarEstado.rejected, (state, action) => {
        state.actualizandoId = null;
        state.errorCambio =
          action.payload ?? { codigo: 0, mensaje: 'No se pudo cambiar el estado del pedido.' };
      });
  },
});

export const { limpiarErrorCambio } = pedidosSlice.actions;
export default pedidosSlice.reducer;
