'use client'

import { useEffect, useState } from 'react'
import { ensureCityKits } from '@/lib/music/city-kit-store'

/** Whether the official kits of these cities were already checked in the database (or could not be): a match mounts
 *  only then, because replacing the kit of a running match would reset its music. */
export function useCityKitsReady(cityIds: readonly (string | null | undefined)[]) {
  const key = [...new Set(cityIds.filter(Boolean))].sort().join(' ')
  const [readyKey, setReadyKey] = useState<string | null>(null)
  useEffect(() => {
    let current = true
    void ensureCityKits(key.split(' ')).then(() => { if (current) setReadyKey(key) })
    return () => { current = false }
  }, [key])
  return readyKey === key
}
