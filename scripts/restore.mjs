#!/usr/bin/env node
// OFFLINE only. Ctrl-C / SIGTERM the sole blog process before taking or restoring a backup.
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync, copyFileSync, statSync } from 'node:fs'
import { createDecipheriv, createHash } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const [source,destination]=process.argv.slice(2)
if(!source||!destination){console.error('Usage: node --env-file=.env scripts/restore.mjs backup.blogbackup .data/blog.sqlite');process.exit(1)}
if(!process.env.NUXT_BACKUP_SECRET){console.error('Set NUXT_BACKUP_SECRET before restoring.');process.exit(1)}
if(resolve(source)===resolve(destination)){console.error('Archive and data file must be different.');process.exit(1)}
try{
 const b=readFileSync(resolve(source));if(b.length<100||b.length>64*1024*1024||b.subarray(0,12).toString()!=='N0TSBACKUP01')throw new Error('Invalid backup header or size')
 const salt=b.subarray(12,28),iv=b.subarray(28,40),check=b.subarray(40,48),data=b.subarray(48)
 const key=createHash('sha256').update('n0ts-backup-v1').update(salt).update(process.env.NUXT_BACKUP_SECRET).digest()
 if(check.compare(createHash('sha256').update('n0ts-backup-check-v1').update(key).digest().subarray(0,8))!==0)throw new Error('Wrong backup key')
 const d=createDecipheriv('aes-256-gcm',key,iv);d.setAuthTag(data.subarray(-16));const sql=Buffer.concat([d.update(data.subarray(0,-16)),d.final()]);const out=resolve(destination)
 const previousWals=['-wal','-shm'].filter(suffix=>existsSync(out+suffix)&&statSync(out+suffix).size>0);if(previousWals.length)throw new Error('An active WAL/SHM exists; stop the server and checkpoint the current database.')
 mkdirSync(dirname(out),{recursive:true});const pending=out+'.restore-pending';writeFileSync(pending,sql,{flag:'wx'});const db=new DatabaseSync(pending,{readOnly:true})
 try{if(db.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok'||!db.prepare('SELECT id FROM users WHERE roleId=1 LIMIT 1').get())throw new Error('Backup failed validation')}finally{db.close()}
 // Database must already be stopped. Keep an emergency copy and sidecars.
 for(const suffix of ['-wal','-shm']){if(existsSync(out+suffix))throw new Error('A WAL or SHM exists; stop the server first and checkpoint the current database.')}
 if(existsSync(out)){const backup=out+'.before-'+Date.now();copyFileSync(out,backup);console.log('Previous database copied to:',backup)}
 renameSync(pending,out);console.log('Restored complete snapshot. Start the blog and verify /, /manage and the article count immediately.')
}catch(e){console.error('Restore cancelled before switching data:',e.message);process.exit(1)}
