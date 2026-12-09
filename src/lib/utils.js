import { useEffect, useState } from 'react'

const PREFIX = 'ctp:'

// State yang otomatis disimpan di localStorage (per browser, tanpa server)
export function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(PREFIX + key)
      return raw ? JSON.parse(raw) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value))
    } catch {
      /* storage penuh / private mode — abaikan */
    }
  }, [key, value])

  return [value, setValue]
}

export function formatDateId(iso, opts = {}) {
  const d = new Date(iso + 'T00:00:00+08:00')
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...opts,
  })
}

export function shortDate(iso) {
  const d = new Date(iso + 'T00:00:00+08:00')
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

export function dayDiff(fromIso, toIso) {
  const a = new Date(fromIso + 'T00:00:00+08:00')
  const b = new Date(toIso + 'T00:00:00+08:00')
  return Math.round((b - a) / 86400000)
}

export function rupiah(n) {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(n))
}

export function yuan(n) {
  const rounded = Math.round(n * 10) / 10
  return '¥' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(rounded)
}