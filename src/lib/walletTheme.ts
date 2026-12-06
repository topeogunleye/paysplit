import type { AccentColor } from '@/api/types'

export interface WalletPalette {
  bg: string
  border: string
  iconBg: string
  bar: string
}

const PALETTES: Record<AccentColor, WalletPalette> = {
  green: { bg: 'bg-[#f1fcf4]', border: 'border-[#d3f6de]', iconBg: '#22a447', bar: '#22a447' },
  orange: { bg: 'bg-[#fff6ef]', border: 'border-[#ffe2cc]', iconBg: '#f97316', bar: '#f97316' },
  purple: { bg: 'bg-[#f6f3ff]', border: 'border-[#e6ddff]', iconBg: '#8b5cf6', bar: '#8b5cf6' },
  blue: { bg: 'bg-[#eff8ff]', border: 'border-[#d6edfd]', iconBg: '#33a7f5', bar: '#33a7f5' },
  red: { bg: 'bg-[#fef2f2]', border: 'border-[#ffd9d9]', iconBg: '#ef4444', bar: '#ef4444' },
  yellow: { bg: 'bg-[#fefce8]', border: 'border-[#fef08a]', iconBg: '#ca8a04', bar: '#ca8a04' },
  teal: { bg: 'bg-[#f0fdfa]', border: 'border-[#ccfbf1]', iconBg: '#0d9488', bar: '#0d9488' },
  pink: { bg: 'bg-[#fdf2f8]', border: 'border-[#fbcfe8]', iconBg: '#ec4899', bar: '#ec4899' },
}

export function walletPalette(accent?: string, hex?: string): WalletPalette {
  const base = PALETTES[(accent as AccentColor) ?? 'blue'] ?? PALETTES.blue
  return hex ? { ...base, iconBg: hex, bar: hex } : base
}
