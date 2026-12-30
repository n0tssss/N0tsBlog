import {describe,it,expect,afterEach} from 'vitest'
import {openDatabase,type DB} from '../server/database/connection'
let db:DB|undefined
afterEach(()=>{db?.close();db=undefined})
describe('SQLite schema and data consistency',()=>{
 it('keeps legacy null strings equivalent and enforces write constraints',()=>{
  db=openDatabase(':memory:')
  expect(db.run("UPDATE roles SET name='博主' WHERE id=1").changes).toBe(1)
  db.run("INSERT INTO users(id,account,password,nickName,email,roleId) VALUES(1,'owner','test-only','N0ts','owner@test.example',1)")
  db.run("INSERT INTO article_classify VALUES(1,'随笔','notes','',0)")
  db.run("INSERT INTO articles(id,title,content,author,isDraft,pageName,classifyId) VALUES(1,'标题','<p>initial body</p>',1,1,NULL,1)")
  expect(db.all("SELECT rowid FROM article_search WHERE article_search MATCH 'initial'")).toHaveLength(1)
  db.run("UPDATE articles SET content='<p>updated body</p>' WHERE id=1")
  expect(db.all("SELECT rowid FROM article_search WHERE article_search MATCH 'initial'")).toHaveLength(0)
  expect(()=>db!.run('INSERT INTO articles(title,content,author,isDraft,classifyId) VALUES(?,?,?,?,?)','另一篇','',999,0,1)).toThrow()
  db.run("INSERT INTO comments(articleId,content,nickName,examine) VALUES(1,'可展示','访客',1)")
  db.run("INSERT INTO comments(articleId,content,nickName,examine) VALUES(1,'待审核','访客',0)")
  expect(db.get<{n:number}>('SELECT count(*) AS n FROM comments WHERE examine=1')?.n).toBe(1)
  expect(db.all('PRAGMA foreign_key_check')).toEqual([])
 })
 it('rolls back a failed multi-table transaction',()=>{
  db=openDatabase(':memory:')
  expect(()=>db!.tx(()=>{db!.run("INSERT INTO users(id,account,password,nickName,email,roleId) VALUES(1,'owner','test-only','测试','a@test.example',1)");throw Error('cancel')})).toThrow('cancel')
  expect(db.get<{n:number}>('SELECT count(*) AS n FROM users')?.n).toBe(0)
 })
})
