"use client";

import { create } from "zustand";

export const useAuthStore = create<{ signingOut: boolean; setSigningOut: (value: boolean) => void }>((set) => ({
  signingOut: false,
  setSigningOut: (signingOut) => set({ signingOut }),
}));
