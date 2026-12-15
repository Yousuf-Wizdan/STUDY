import { DatabaseSync } from 'node:sqlite'

const db=new DatabaseSync(process.argv[2],{readOnly:true})
try {
  if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')process.exitCode=1
} finally {
  db.close()
}
