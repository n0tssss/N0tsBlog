#!/usr/bin/env node
// Offline upgrade staging only: creates a fresh empty SQLite file with the required
// roles. No dump records are copied, inferred, or published by this tool.
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {bundledSchema} from '../server/database/schema.ts'
if(process.env.ALLOW_LEGACY_IMPORT!=='1'){console.error('Set ALLOW_LEGACY_IMPORT=1 after backing up the source and destination.');process.exit(1)}
const [source,target]=process.argv.slice(2)
if(!source||!target||resolve(source)===resolve(target)||existsSync(resolve(target))){console.error('Usage: npm run db:convert -- dump.sql new.sqlite (a new path distinct from source)');process.exit(1)}
try{
 const db=new DatabaseSync(resolve(target));db.exec('PRAGMA foreign_keys=ON;')
 try{
  db.exec(bundledSchema)
  db.exec("INSERT OR IGNORE INTO roles(id,name,color) VALUES(0,'待确认','#91a4b8'),(1,'站长','#3a9a86'),(2,'管理员','#687fa8'),(3,'作者','#44566e')")
  console.log('Staging DB created with '+(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").get().n)+' tables. No old records have been converted.')
 }finally{db.close()}
}catch(e){console.error(e.message);process.exitCode=1}
