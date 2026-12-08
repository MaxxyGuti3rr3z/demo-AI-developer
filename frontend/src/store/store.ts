import { configureStore } from '@reduxjs/toolkit';

import authReducer from './authSlice';
import compradorReducer from './compradorSlice';
import productosReducer from './productosSlice';

export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      productos: productosReducer,
      comprador: compradorReducer,
    },
  });
}

export const store = makeStore();

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
