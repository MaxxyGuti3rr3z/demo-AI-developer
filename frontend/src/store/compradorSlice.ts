import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { api, toApiErrorInfo } from '../api/client';
import type {
  ApiErrorInfo,
  CooperativaResumen,
  Pedido,
  PedidoInput,
  Producto,
} from '../api/types';

type EstadoCarga = 'idle' | 'cargando' | 'error';

interface CompradorState {
  cooperativas: CooperativaResumen[];
  cooperativasEstado: EstadoCarga;
  cooperativasError: string | null;

  cooperativaId: number | null;
  productos: Producto[];
  productosEstado: EstadoCarga;
  productosError: string | null;

  cantidades: Record<number, number>;

  pedido: Pedido | null;
  creandoPedido: boolean;
  pedidoError: ApiErrorInfo | null;
}

const initialState: CompradorState = {
  cooperativas: [],
  cooperativasEstado: 'idle',
  cooperativasError: null,
  cooperativaId: null,
  productos: [],
  productosEstado: 'idle',
  productosError: null,
  cantidades: {},
  pedido: null,
  creandoPedido: false,
  pedidoError: null,
};

export const cargarCooperativas = createAsyncThunk<
  CooperativaResumen[],
  string,
  { rejectValue: ApiErrorInfo }
>('comprador/cooperativas', async (token, { rejectWithValue }) => {
  try {
    return await api.listarCooperativas(token);
  } catch (error: unknown) {
    return rejectWithValue(toApiErrorInfo(error));
  }
});

export const cargarProductosDeCooperativa = createAsyncThunk<
  Producto[],
  { token: string; cooperativaId: number },
  { rejectValue: ApiErrorInfo }
>('comprador/productos', async ({ token, cooperativaId }, { rejectWithValue }) => {
  try {
    return await api.listarProductosDeCooperativa(token, cooperativaId);
  } catch (error: unknown) {
    return rejectWithValue(toApiErrorInfo(error));
  }
});

export const crearPedido = createAsyncThunk<
  Pedido,
  { token: string; input: PedidoInput },
  { rejectValue: ApiErrorInfo }
>('comprador/crearPedido', async ({ token, input }, { rejectWithValue }) => {
  try {
    return await api.crearPedido(token, input);
  } catch (error: unknown) {
    return rejectWithValue(toApiErrorInfo(error));
  }
});

const compradorSlice = createSlice({
  name: 'comprador',
  initialState,
  reducers: {
    reiniciarCompra(state) {
      state.cooperativas = [];
      state.cooperativasEstado = 'idle';
      state.cooperativasError = null;
      state.cooperativaId = null;
      state.productos = [];
      state.productosEstado = 'idle';
      state.productosError = null;
      state.cantidades = {};
      state.pedido = null;
      state.creandoPedido = false;
      state.pedidoError = null;
    },
    elegirCooperativa(state, action: PayloadAction<number>) {
      state.cooperativaId = action.payload;
      state.productos = [];
      state.productosEstado = 'idle';
      state.productosError = null;
      state.cantidades = {};
      state.pedido = null;
      state.pedidoError = null;
    },
    setCantidad(state, action: PayloadAction<{ productoId: number; cantidad: number }>) {
      const { productoId, cantidad } = action.payload;
      state.pedidoError = null;
      if (cantidad <= 0) {
        delete state.cantidades[productoId];
        return;
      }
      state.cantidades[productoId] = cantidad;
    },
    limpiarPedidoError(state) {
      state.pedidoError = null;
    },
    vaciarCarrito(state) {
      state.cantidades = {};
      state.pedidoError = null;
    },
    reiniciarPedido(state) {
      state.pedido = null;
      state.cantidades = {};
      state.pedidoError = null;
      state.creandoPedido = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(cargarCooperativas.pending, (state) => {
        state.cooperativasEstado = 'cargando';
        state.cooperativasError = null;
      })
      .addCase(cargarCooperativas.fulfilled, (state, action) => {
        state.cooperativasEstado = 'idle';
        state.cooperativas = action.payload;
      })
      .addCase(cargarCooperativas.rejected, (state, action) => {
        state.cooperativasEstado = 'error';
        state.cooperativasError =
          action.payload?.mensaje ?? 'No se pudieron cargar las cooperativas.';
      })
      .addCase(cargarProductosDeCooperativa.pending, (state) => {
        state.productosEstado = 'cargando';
        state.productosError = null;
      })
      .addCase(cargarProductosDeCooperativa.fulfilled, (state, action) => {
        state.productosEstado = 'idle';
        state.productos = action.payload;
      })
      .addCase(cargarProductosDeCooperativa.rejected, (state, action) => {
        state.productosEstado = 'error';
        state.productosError = action.payload?.mensaje ?? 'No se pudieron cargar los productos.';
      })
      .addCase(crearPedido.pending, (state) => {
        state.creandoPedido = true;
        state.pedidoError = null;
        state.pedido = null;
      })
      .addCase(crearPedido.fulfilled, (state, action) => {
        state.creandoPedido = false;
        state.pedido = action.payload;
      })
      .addCase(crearPedido.rejected, (state, action) => {
        state.creandoPedido = false;
        state.pedidoError =
          action.payload ?? { codigo: 0, mensaje: 'No se pudo crear el pedido.' };
      });
  },
});

export const {
  elegirCooperativa,
  limpiarPedidoError,
  reiniciarCompra,
  reiniciarPedido,
  setCantidad,
  vaciarCarrito,
} = compradorSlice.actions;

export default compradorSlice.reducer;
