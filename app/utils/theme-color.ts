export const DEFAULT_THEME_COLOR = '#5fb4f1'

type Rgb = [number, number, number]

export function normalizeThemeColor(value: unknown): string {
  const raw = String(value ?? '').trim()
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase()
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    return ('#' + raw.slice(1).split('').map(char => char + char).join('')).toLowerCase()
  }
  return DEFAULT_THEME_COLOR
}

function parseHex(value: string): Rgb {
  const hex = normalizeThemeColor(value)
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
}

function toHex(rgb: Rgb): string {
  return '#' + rgb.map(channel => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0')).join('')
}

function mix(a: Rgb, b: Rgb, amount: number): Rgb {
  return [a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount, a[2] + (b[2] - a[2]) * amount]
}

function luminance(rgb: Rgb): number {
  const linear = (channel: number) => {
    const value = channel / 255
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2])
}

function contrastFor(rgb: Rgb): string {
  return luminance(rgb) > 0.58 ? '#10233a' : '#ffffff'
}

/** CSS custom properties shared by the public theme, Element Plus and the writing room. */
export function themeColorVars(value: unknown): Record<string, string> {
  const base = parseHex(normalizeThemeColor(value))
  const white: Rgb = [255, 255, 255]
  const black: Rgb = [0, 0, 0]
  const soft = mix(base, white, 0.88)
  const soft2 = mix(base, white, 0.94)
  const soft3 = mix(base, white, 0.78)
  const border = mix(base, white, 0.55)
  const dark = mix(base, black, 0.12)
  const deep = mix(base, black, 0.28)
  const deeper = mix(base, black, 0.38)
  const [r, g, b] = base.map(channel => Math.round(channel)) as Rgb
  return {
    '--theme-color': toHex(base),
    '--theme-color-rgb': `${r}, ${g}, ${b}`,
    '--theme-color-soft': toHex(soft),
    '--theme-color-soft-2': toHex(soft2),
    '--theme-color-soft-3': toHex(soft3),
    '--theme-color-border': toHex(border),
    '--theme-color-dark': toHex(dark),
    '--theme-color-deep': toHex(deep),
    '--theme-color-deeper': toHex(deeper),
    '--theme-color-contrast': contrastFor(base),
    '--theme-color-strong-contrast': contrastFor(deep),
    '--theme-color-shadow': `rgba(${r}, ${g}, ${b}, 0.25)`,
    '--el-color-primary': toHex(base),
    '--el-color-primary-light-3': toHex(mix(base, white, 0.3)),
    '--el-color-primary-light-5': toHex(mix(base, white, 0.5)),
    '--el-color-primary-light-7': toHex(mix(base, white, 0.7)),
    '--el-color-primary-light-8': toHex(mix(base, white, 0.8)),
    '--el-color-primary-light-9': toHex(mix(base, white, 0.9)),
    '--el-color-primary-dark-2': toHex(mix(base, black, 0.2)),
  }
}
