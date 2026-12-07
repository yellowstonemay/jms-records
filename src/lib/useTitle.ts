import { useEffect } from 'react'

const SUFFIX = 'JMS Records'

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} — ${SUFFIX}` : `${SUFFIX} — We Upload. You Get Heard.`
  }, [title])
}
