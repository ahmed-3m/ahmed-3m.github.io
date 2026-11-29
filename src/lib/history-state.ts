/**
 * Preserve the site's history data when updating a URL through the native API.
 */
export function readHistoryStateForUpdate(): Record<string, unknown> | null {
  const state = window.history.state as Record<string, unknown> | null
  if (!state || typeof state !== 'object') return null

  // Before App Router installs its wrappers, the native API must retain Next's
  // existing state. Afterwards, Next needs its markers omitted so it copies
  // the current router state and synchronizes its search params with the URL.
  if (window.history.replaceState === History.prototype.replaceState) return state

  const next = { ...state }
  delete next.__NA
  delete next._N
  delete next.__N
  delete next.__PRIVATE_NEXTJS_INTERNALS_TREE
  return next
}
