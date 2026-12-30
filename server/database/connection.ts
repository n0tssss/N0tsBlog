import { mkdirSync, existsSync } from 'node:fs'
import { bundledSchema } from './schema'
import { dirname, resolve } from 'node:path'
import { DatabaseSync, type StatementSync, type SQLInputValue } from 'node:sqlite'

export interface DB {
  get<T>(sql: string, ...args: SQLInputValue[]): T | undefined
  all<T>(sql: string, ...args: SQLInputValue[]): T[]
  run(sql: string, ...args: SQLInputValue[]): { changes: number; lastId: number }
  tx<T>(fn: () => T): T
  exec(sql: string): void
  close(): void
  checkpoint(): void
}

export function openDatabase(file: string): DB {
  if (file !== ':memory:') mkdirSync(dirname(resolve(file)), { recursive: true })
  const db = new DatabaseSync(file)
  const cache = new Map<string, StatementSync>()
  const statement = (sql: string) => {
    let s = cache.get(sql)
    if (!s) { s = db.prepare(sql); cache.set(sql, s) }
    return s
  }
  const tx = <T>(fn: () => T): T => {
    if (db.isTransaction) return fn()
    db.exec('BEGIN IMMEDIATE')
    try { const result = fn(); db.exec('COMMIT'); return result }
    catch (error) { if (db.isTransaction) db.exec('ROLLBACK'); throw error }
  }
  const adapter: DB = {
    get<T>(sql: string, ...args: SQLInputValue[]) { return statement(sql).get(...args) as T | undefined },
    all<T>(sql: string, ...args: SQLInputValue[]) { return statement(sql).all(...args) as T[] },
    run(sql: string, ...args: SQLInputValue[]) { const r = statement(sql).run(...args); return { changes: Number(r.changes), lastId: Number(r.lastInsertRowid) } },
    tx,
    exec(sql: string) { db.exec(sql); cache.clear() },
    close() { cache.clear(); if (db.isOpen) db.close() },
    checkpoint() { if (!db.isTransaction) { cache.clear(); db.exec('PRAGMA optimize; PRAGMA wal_checkpoint(PASSIVE);') } },
  }
  try {
    db.exec(bundledSchema)
    db.exec("INSERT OR IGNORE INTO roles(id,name,color) VALUES(0,'待确认','#91a4b8'),(1,'站长','#3a9a86'),(2,'管理员','#687fa8'),(3,'作者','#44566e')")
    // Existing installations gain the configurable accent without touching
    // real content. Empty first-run databases receive it from workspace-start.
    db.exec("INSERT OR IGNORE INTO configures(name,introduce,value,isPublic) SELECT 'themeColor','主题色','#5fb4f1',1 WHERE EXISTS (SELECT 1 FROM configures)")
  } catch(error){db.close();throw error}
  return adapter
}

export function databasePath(value: string) {
  return value === ':memory:' ? value : resolve(value)
}
