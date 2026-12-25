import { apiClient } from "@/lib/api-client";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  link?: string;
}

export function fetchNotifications(): Promise<AppNotification[]> {
  return apiClient<AppNotification[]>("/notifications");
}

export function markNotificationRead(id: string): Promise<void> {
  return apiClient<void>(`/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
  });
}

export function markAllNotificationsRead(): Promise<void> {
  return apiClient<void>("/notifications/read-all", {
    method: "PATCH",
  });
}