import { DatabaseSync } from 'node:sqlite'
import { backupSchema, activeSchema, defaults, dataSchema, schemas, settingsSchema } from '../shared/model'
import type { Active, Settings, Table, Session } from '../shared/model'

export class Database {
  readonly sql: DatabaseSync
  constructor(path:string){
    this.sql=new DatabaseSync(path)
    this.sql.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000')
    const version=this.sql.prepare('PRAGMA user_version').get()?.user_version
    if(version===0) this.transaction(()=>this.sql.exec(`
      CREATE TABLE records (table_name TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL CHECK(json_valid(value)), PRIMARY KEY(table_name,id)) STRICT;
      CREATE TABLE app_state (key TEXT PRIMARY KEY, value TEXT NOT NULL CHECK(json_valid(value))) STRICT;
      CREATE INDEX session_start ON records(json_extract(value,'$.segments[0].start')) WHERE table_name='sessions';
      PRAGMA user_version=1;
    `))
    else if(version!==1) throw new Error('This database requires a different version of Studyline.')
  }
  transaction<T>(run:()=>T):T{
    this.sql.exec('BEGIN IMMEDIATE')
    try {const result=run();this.sql.exec('COMMIT');return result}
    catch(error){this.sql.exec('ROLLBACK');throw error}
  }
  readState(key:string):unknown {
    const row=this.sql.prepare('SELECT value FROM app_state WHERE key=?').get(key)
    return typeof row?.value==='string' ? JSON.parse(row.value) : null
  }
  state(key:string,value:unknown){
    this.sql.prepare('INSERT INTO app_state VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value))
  }
  get settings(){return settingsSchema.parse({...defaults,...Object(this.readState('settings'))})}
  set settings(value:Settings){this.state('settings',value)}
  get active(){return activeSchema.nullable().parse(this.readState('active'))}
  set active(value:Active|null){this.state('active',value)}
  put(table:Table,input:unknown){
    const value=schemas[table].parse(input)
    this.sql.prepare('INSERT INTO records VALUES (?,?,?) ON CONFLICT(table_name,id) DO UPDATE SET value=excluded.value').run(table,value.id,JSON.stringify(value))
  }
  has(table:Table,id:string){return Boolean(this.sql.prepare('SELECT 1 FROM records WHERE table_name=? AND id=?').get(table,id))}
  remove(table:Table,id:string){this.sql.prepare('DELETE FROM records WHERE table_name=? AND id=?').run(table,id)}
  data(){
    const data: Record<string, unknown[]> = Object.fromEntries(Object.keys(schemas).map(key=>[key,[]]))
    for(const row of this.sql.prepare('SELECT table_name,value FROM records ORDER BY rowid').iterate()){
      if(typeof row.table_name==='string' && typeof row.value==='string') data[row.table_name]?.push(JSON.parse(row.value))
    }
    return dataSchema.parse(data)
  }
  finish(session:Session){if(!this.has('sessions',session.id))this.put('sessions',session)}
  export(){return {version:1,settings:this.settings,data:this.data()}}
  restore(input:unknown){
    const backup=backupSchema.parse(input)
    for(const rows of Object.values(backup.data)){
      if(new Set(rows.map(row=>row.id)).size!==rows.length)throw new Error('Backup contains duplicate records.')
    }
    this.transaction(()=>{
      this.sql.exec('DELETE FROM records')
      for(const table of Object.keys(schemas)){
        if(!Object.hasOwn(backup.data,table))continue
        const key=schemasKey(table)
        for(const row of backup.data[key])this.put(key,row)
      }
      this.settings=backup.settings
      this.active=null
    })
  }
}
function schemasKey(key:string):keyof typeof schemas {
  if(isTable(key))return key
  throw new Error('Unknown database table')
}
function isTable(key:string):key is Table{return Object.hasOwn(schemas,key)}

