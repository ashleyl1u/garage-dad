import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/**
 * Returns a function that goes back one page if this page was reached inside the app, or otherwise
 * (opened from a link, a bookmark or a fresh tab) replaces it with `fallback`. Use it for Cancel, after
 * saving an edit and after a delete, so the history never holds the same page twice.
 */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  const location = useLocation()
  // React Router gives the first page loaded in this tab the key 'default'.
  const hasHistory = location.key !== 'default'
  return useCallback(() => {
    if (hasHistory) navigate(-1)
    else navigate(fallback, { replace: true })
  }, [hasHistory, navigate, fallback])
}
