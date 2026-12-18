export function resumePage(total: number, progress: number, lastPage?: number) {
  const legacy = Math.ceil(progress * total / 100)
  return Math.max(1, Math.min(total, lastPage ?? legacy))
}

export function percentRead(page: number, total: number) {
  if (page >= total) return 100
  return Math.max(0.01, Math.min(99.99, Math.round(page * 10000 / total) / 100))
}
