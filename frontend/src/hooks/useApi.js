import { useState, useEffect, useCallback, useRef } from 'react'
import { extractError } from '@/utils/helpers'

/**
 * Generic data fetching hook.
 * @param {Function} apiFn - async function that returns axios response
 * @param {Object} options - { immediate: bool, deps: [] }
 */
export function useApi(apiFn, options = {}) {
  const { immediate = true, deps = [] } = options
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(immediate)
  const [error, setError] = useState(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const execute = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiFn(...args)
      const payload = res.data?.data ?? res.data
      if (mountedRef.current) {
        setData(payload)
        return payload
      }
    } catch (err) {
      if (mountedRef.current) setError(extractError(err))
      throw err
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (immediate) execute()
  }, [execute]) // eslint-disable-line react-hooks/exhaustive-deps

  return { data, loading, error, execute, setData }
}

/**
 * Mutation hook (POST/PUT/DELETE).
 * Does not auto-execute — call mutate() manually.
 */
export function useMutation(apiFn) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const mutate = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiFn(...args)
      return res.data?.data ?? res.data
    } catch (err) {
      const msg = extractError(err)
      setError(msg)
      throw err
    } finally {
      setLoading(false)
    }
  }, [apiFn])

  return { mutate, loading, error, setError }
}
