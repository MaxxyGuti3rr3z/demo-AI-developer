import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

import { api, toApiErrorInfo } from '../api/client';
import type { ApiErrorInfo, Producto, ProductoInput } from '../api/types';

interface ProductosState {
  items: Producto[];
  cargando: boolean;
  error: string | null;
  creando: boolean;
  errorCreacion: string | null;
}

const initialState: ProductosState = {
  items: [],
  cargando: false,
  error: null,
  creando: false,
  errorCreacion: null,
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

const productosSlice = createSlice({
  name: 'productos',
  initialState,
  reducers: {},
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
      });
  },
});

export default productosSlice.reducer;
