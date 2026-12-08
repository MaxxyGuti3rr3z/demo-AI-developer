import { configureStore } from '@reduxjs/toolkit';

import authReducer from './authSlice';
import compradorReducer from './compradorSlice';
import pedidosReducer from './pedidosSlice';
import productosReducer from './productosSlice';
import ventasReducer from './ventasSlice';

export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      productos: productosReducer,
      comprador: compradorReducer,
      pedidos: pedidosReducer,
      ventas: ventasReducer,
    },
  });
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
