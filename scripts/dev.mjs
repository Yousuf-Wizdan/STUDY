import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const require=createRequire(import.meta.url)
const env={...process.env}
delete env.ELECTRON_RUN_AS_NODE
const child=spawn(require('electron'),['.',...process.argv.slice(2)],{stdio:'inherit',env})
child.once('error',error=>{process.stderr.write(error.message+'\n');process.exitCode=1})
child.once('exit',code=>{process.exitCode=code??1})
process.once('SIGINT',()=>child.kill())
process.once('SIGTERM',()=>child.kill())

