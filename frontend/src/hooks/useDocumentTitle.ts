import { useEffect } from 'react'

// Tarayıcı sekmesinde hangi ekranda olunduğunu gösterir: "SRV-20261128-3CF06B · FixTrack"
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} · FixTrack` : 'FixTrack'
  }, [title])
}
