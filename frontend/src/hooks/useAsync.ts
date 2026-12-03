import { useCallback, useEffect, useState, type DependencyList } from 'react'
import { errorMessage } from '../api/errors'

interface AsyncState<T> {
  data: T | undefined
  error: string | null
  loading: boolean
}

// Sayfa açıldığında veriyi yükler; deps değişince veya reload() çağrılınca tekrar yükler.
export function useAsync<T>(load: () => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<AsyncState<T>>({ data: undefined, error: null, loading: true })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    load().then(
      (data) => {
        if (!cancelled) setState({ data, error: null, loading: false })
      },
      (error: unknown) => {
        if (!cancelled) setState((prev) => ({ ...prev, error: errorMessage(error), loading: false }))
      },
    )
    return () => {
      cancelled = true
    }
    // load her render'da yeni fonksiyon olur; tetikleyici olarak deps kullanılır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true }))
    setVersion((v) => v + 1)
  }, [])

  return { ...state, reload }
}
