import { useAuthStore } from "./authStore";
import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { api } from "./services/api";

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
});

setupListeners(store.dispatch);

export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof store.getState>;

// Clear cached progress, admin data and study answers between accounts.
if (typeof window !== "undefined") {
  useAuthStore.subscribe((state, previous) => {
    if (previous.user && state.user?.id !== previous.user.id) store.dispatch(api.util.resetApiState())
  })
}
