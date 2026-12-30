export class BlogError extends Error {
  constructor(public status: number, message: string, public code = 'REQUEST_FAILED', public fields?: Record<string, string>) {
    super(message)
    this.name = 'BlogError'
  }
}
export function fail(status: number, message: string, code?: string, fields?: Record<string,string>): never { throw new BlogError(status, message, code, fields) }

export function parseInput<T>(schema: { safeParse: (value: unknown) => { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (parsed.success) return parsed.data
  const fields: Record<string, string> = {}
  for (const issue of parsed.error.issues) {
    const p = issue.path.join('.')
    if (p && !fields[p]) fields[p] = issue.message
  }
  fail(400, parsed.error.issues[0]?.message || '请检查填写的内容', 'VALIDATION', fields)
}

export function pageArgs(pageIndex: unknown, pageSize: unknown, max = 100) {
  const index = Math.max(1, Number.isSafeInteger(Number(pageIndex)) ? Number(pageIndex) : 1)
  const size = Math.min(max, Math.max(1, Number.isSafeInteger(Number(pageSize)) ? Number(pageSize) : 12))
  return { index, size, offset: (index - 1) * size }
}
export function listPage<T>(rows: T[], total: number, index: number, size: number): {pageIndex:number;pageSize:number;totalSize:number;totalPage:number;rows:T[]} {
  return { pageIndex: index, pageSize: size, totalSize: total, totalPage: Math.ceil(total / size), rows }
}
export function likeTerm(value: string) { return '%' + value.replace(/[\\_%]/g, '\\$&') + '%' }
export function integer(value: unknown, field: string): number {
  if (value === null || value === undefined || value === '' || !/^\d+$/.test(String(value))) fail(400, `${field}格式不正确`, 'VALIDATION', { [field]: '请输入有效编号' })
  const n = Number(value)
  if (!Number.isSafeInteger(n)) fail(400, `${field}超出范围`)
  return n
}
export function safeInteger(value: unknown, fallback = 0) {
  const text = String(value ?? '').trim()
  if (!/^\d+$/.test(text)) return fallback
  const n = Number(text)
  return Number.isSafeInteger(n) ? n : fallback
}
