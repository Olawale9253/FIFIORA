import { apiClient } from "@/lib/api-client";
import type { Address, User } from "@/types";

export function fetchProfile(): Promise<User> {
  return apiClient<User>("/account/profile");
}

export function updateProfile(payload: Partial<User>): Promise<User> {
  return apiClient<User>("/account/profile", {
    method: "PATCH",
    body: payload,
  });
}

export function requestAccountDeletion(): Promise<void> {
  return apiClient<void>("/account/delete", {
    method: "POST",
  });
}

export function fetchAddresses(): Promise<Address[]> {
  return apiClient<Address[]>("/account/addresses");
}

export function createAddress(
  payload: Omit<Address, "id">
): Promise<{ id: string }> {
  return apiClient<{ id: string }>("/account/addresses", {
    method: "POST",
    body: payload,
  });
}

export function deleteAddress(id: string): Promise<void> {
  return apiClient<void>(`/account/addresses/${id}`, {
    method: "DELETE",
  });
}

export function submitSupportMessage(payload: {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  return apiClient<void>("/support/messages", {
    method: "POST",
    body: payload,
  });
}