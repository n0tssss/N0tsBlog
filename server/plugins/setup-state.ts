export default defineNitroPlugin(()=>{
 const db=useDb()
 db.run("INSERT INTO configures(name,value,isPublic) SELECT 'lampOn','1',1 WHERE NOT EXISTS (SELECT id FROM configures)")
})
