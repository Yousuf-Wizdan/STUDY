import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { expect, it } from 'vitest'

it('applies group and backup policies for two separate accounts',async()=>{
  const pg=new PGlite()
  const alice='761dfc11-5b96-41fd-ab21-d90d65bb414b'
  const bob='4245d986-a667-4d2e-b633-c847bb41eae0'
  try{
    await pg.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      grant usage on schema auth to authenticated,anon;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
      $$;
      create publication supabase_realtime;
      insert into auth.users values('${alice}'),('${bob}');
    `)
    await pg.exec(await readFile('cloud/schema.sql','utf8'))
    const act=async(user:string)=>{
      await pg.exec('reset role; set role authenticated;')
      await pg.query("select set_config('request.jwt.claim.sub', $1, false)",[user])
    }
    await act(alice)
    const created=await pg.query<{id:string}>("select sl_create_group('Practice',false,120) as id")
    const group=created.rows[0].id
    const invite=(await pg.query<{code:string}>('select sl_invite($1) as code',[group])).rows[0].code
    await pg.query("insert into sl_backups(user_id,payload) values ($1,'{}')",[alice])
    await pg.query("select sl_set_sharing($1,'Alice',true,true,true)",[group])
    await pg.query("select sl_heartbeat($1,true,'Algorithms',19)",[group])
    await pg.query("insert into sl_totals(group_id,user_id,day,seconds,longest) values($1,$2,current_date,300,240)",[group,alice])
    await act(bob)
    expect((await pg.query('select * from sl_groups')).rows).toHaveLength(0)
    expect((await pg.query('select * from sl_backups')).rows).toHaveLength(0)
    await expect(pg.query('select sl_join_group($1)',[group])).rejects.toThrow('unavailable')
    await pg.query('select sl_join_group($1)',[invite])
    expect((await pg.query('select * from sl_live')).rows).toHaveLength(1)
    expect((await pg.query('select * from sl_totals')).rows).toHaveLength(1)
    await expect(pg.query("insert into sl_totals(group_id,user_id,day,seconds,longest) values($1,$2,current_date,400,300)",[group,bob])).rejects.toThrow()
    await expect(pg.query("insert into sl_messages(group_id,user_id,text) values($1,$2,'impostor')",[group,alice])).rejects.toThrow()
    await pg.query("insert into sl_messages(group_id,user_id,text) values($1,$2,'Study together')",[group,bob])
    await act(alice)
    expect((await pg.query('select * from sl_messages')).rows).toHaveLength(1)
    await pg.query("select sl_set_sharing($1,'Alice',false,false,false)",[group])
    expect((await pg.query('select * from sl_live')).rows).toHaveLength(0)
    expect((await pg.query('select * from sl_totals')).rows).toHaveLength(0)
  }finally{await pg.close()}
},20000)

