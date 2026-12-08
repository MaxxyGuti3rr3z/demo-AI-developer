import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { api, toApiErrorInfo } from '../api/client';
import type { ApiErrorInfo, Producto, ProductoInput } from '../api/types';

interface ProductosState {
  items: Producto[];
  cargando: boolean;
  error: string | null;
  creando: boolean;
  errorCreacion: string | null;
  editandoId: number | null;
  errorEdicion: ApiErrorInfo | null;
}

const initialState: ProductosState = {
  items: [],
  cargando: false,
  error: null,
  creando: false,
  errorCreacion: null,
  editandoId: null,
  errorEdicion: null,
};

export const cargarMisProductos = createAsyncThunk<Producto[], string, { rejectValue: ApiErrorInfo }>(
  'productos/cargar',
  async (token, { rejectWithValue }) => {
    try {
      return await api.listarMisProductos(token);
    } catch (error: unknown) {
      return rejectWithValue(toApiErrorInfo(error));
    }
  },
);

export const crearProducto = createAsyncThunk<
  Producto,
  { token: string; input: ProductoInput },
  { rejectValue: ApiErrorInfo }
>('productos/crear', async ({ token, input }, { rejectWithValue }) => {
  try {
    return await api.crearProducto(token, input);
  } catch (error: unknown) {
    return rejectWithValue(toApiErrorInfo(error));
  }
});

export const editarProducto = createAsyncThunk<
  Producto,
  { token: string; id: number; input: ProductoInput },
  { rejectValue: ApiErrorInfo }
>('productos/editar', async ({ token, id, input }, { rejectWithValue }) => {
  try {
    return await api.editarProducto(token, id, input);
  } catch (error: unknown) {
    return rejectWithValue(toApiErrorInfo(error));
  }
});

const productosSlice = createSlice({
  name: 'productos',
  initialState,
  reducers: {
    limpiarErrorEdicion(state) {
      state.errorEdicion = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(cargarMisProductos.pending, (state) => {
        state.cargando = true;
        state.error = null;
      })
      .addCase(cargarMisProductos.fulfilled, (state, action) => {
        state.cargando = false;
        state.items = action.payload;
      })
      .addCase(cargarMisProductos.rejected, (state, action) => {
        state.cargando = false;
        state.error = action.payload?.mensaje ?? 'No se pudieron cargar los productos.';
      })
      .addCase(crearProducto.pending, (state) => {
        state.creando = true;
        state.errorCreacion = null;
      })
      .addCase(crearProducto.fulfilled, (state, action) => {
        state.creando = false;
        state.items = [...state.items, action.payload];
      })
      .addCase(crearProducto.rejected, (state, action) => {
        state.creando = false;
        state.errorCreacion = action.payload?.mensaje ?? 'No se pudo crear el producto.';
      })
      .addCase(editarProducto.pending, (state, action) => {
        state.editandoId = action.meta.arg.id;
        state.errorEdicion = null;
      })
      .addCase(editarProducto.fulfilled, (state, action) => {
        state.editandoId = null;
        const indice = state.items.findIndex((producto) => producto.id === action.payload.id);
        if (indice !== -1) {
          state.items[indice] = action.payload;
        }
      })
      .addCase(editarProducto.rejected, (state, action) => {
        state.editandoId = null;
        state.errorEdicion =
          action.payload ?? { codigo: 0, mensaje: 'No se pudo guardar el producto.' };
      });
  },
});

export const { limpiarErrorEdicion } = productosSlice.actions;
export default productosSlice.reducer;
