import { apiClient } from "@/lib/api-client";
import type { User } from "@/types";

export interface LoginPayload {
  identifier: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResponse {
  user: User;
  token?: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
}

export function requestPasswordReset(email: string): Promise<void> {
  return apiClient<void>("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export async function login(
  payload: LoginPayload
): Promise<LoginResponse> {
  return apiClient<LoginResponse>("/auth/login", {
    method: "POST",
    body: payload,
  });
}

export async function register(
  payload: RegisterPayload
): Promise<LoginResponse> {
  return apiClient<LoginResponse>("/auth/register", {
    method: "POST",
    body: payload,
  });
}

export async function logout(): Promise<void> {
  await apiClient<void>("/auth/logout", { method: "POST" });
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("fifiora_admin_token");
  }
}

export function fetchCurrentUser(): Promise<User> {
  return apiClient<User>("/auth/me", { cache: "no-store" });
}