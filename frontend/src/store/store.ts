import { configureStore } from '@reduxjs/toolkit'

import { recipesApi } from '@/store/api/recipesApi'
import appReducer from '@/store/slices/appSlice'

export const store = configureStore({
  reducer: {
    app: appReducer,
    [recipesApi.reducerPath]: recipesApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(recipesApi.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
