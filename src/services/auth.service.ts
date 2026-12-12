import { api } from "@/lib/api";
import type { AuthUser, LoginCredentials } from "@/types/auth";

export const authService = {
  async login(credentials: LoginCredentials) {
    const response = await api.post<{ data: { user: AuthUser } }>("/auth/login", credentials);
    return response.data.data.user;
  },

  async me() {
    const response = await api.get<{ data: AuthUser }>("/auth/me");
    return response.data.data;
  },

  async logout() {
    const response = await api.post<{ revocationConfirmed: boolean }>("/auth/logout", undefined, {
      validateStatus: (status) => status === 200 || status === 503,
    });
    if (typeof response.data.revocationConfirmed !== "boolean") throw new Error("Invalid logout response.");
    return response.data.revocationConfirmed;
  },

  async updatePassword(action: "forgot-password" | "reset-password" | "change-password", fields: Record<string, string>) {
    const response = await api.post<{ message: string }>(`/auth/${action}`, fields);
    return response.data.message;
  },
};
