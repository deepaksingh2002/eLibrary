import { useAuthStore } from "../store/authStore"
import { getApiBaseUrl } from "./apiBaseUrl"

// Axios and RTK Query share the rotating cookie. Only one refresh may run per session.
const pending = new Map<string, Promise<string | null>>()
export function refreshSession(previous: string): Promise<string | null> {
  const current = useAuthStore.getState().accessToken
  if (!current || current !== previous) return Promise.resolve(null)
  const request = pending.get(previous)
  if (request) return request
  const next = (async () => {
    try {
      const response = await fetch(getApiBaseUrl() + "/api/auth/refresh", {
        method: "POST", credentials: "include",
      })
      if (useAuthStore.getState().accessToken !== previous) return null
      if (response.status === 401) useAuthStore.getState().logout()
      if (!response.ok) return null
      const data = await response.json()
      if (typeof data.accessToken !== "string" || useAuthStore.getState().accessToken !== previous) return null
      useAuthStore.getState().updateToken(data.accessToken)
      return data.accessToken
    } catch {
      return null
    } finally {
      pending.delete(previous)
    }
  })()
  pending.set(previous, next)
  return next
}
