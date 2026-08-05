import { apiFetch } from "../lib/apiFetch"

const BASE_URL = "http://localhost:5000/api/notifications"

export async function fetchNotifications() {
  const res = await apiFetch(BASE_URL)
  if (!res.ok) throw new Error("Failed to fetch notifications")
  return res.json()
}

export async function markNotificationRead(id) {
  const res = await apiFetch(`${BASE_URL}/${id}/read`, { method: "PATCH" })
  if (!res.ok) throw new Error("Failed to mark notification as read")
  return res.json()
}

export async function markAllNotificationsRead() {
  const res = await apiFetch(`${BASE_URL}/read-all`, { method: "PATCH" })
  if (!res.ok) throw new Error("Failed to mark notifications as read")
  return res.json()
}