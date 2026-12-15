begin;

create table public.sl_groups (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null references auth.users on delete cascade,
 name text not null check (length(btrim(name)) between 1 and 80),
 public boolean not null default false,
 goal_minutes integer not null default 0 check (goal_minutes between 0 and 1440)
);
create table public.sl_group_codes (
 group_id uuid primary key references public.sl_groups on delete cascade,
 code uuid not null unique default gen_random_uuid()
);
create table public.sl_members (
 group_id uuid not null references public.sl_groups on delete cascade,
 user_id uuid not null references auth.users on delete cascade,
 display_name text not null default 'Study member' check (length(btrim(display_name)) between 1 and 80),
 share_totals boolean not null default false,
 share_live boolean not null default false,
 share_subject boolean not null default false,
 primary key(group_id,user_id)
);
create index sl_members_user on public.sl_members(user_id);
create table public.sl_totals (
 group_id uuid not null,
 user_id uuid not null,
 day date not null,
 seconds integer not null check(seconds between 0 and 90000),
 longest integer not null check(longest between 0 and seconds),
 primary key(group_id,user_id,day),
 foreign key(group_id,user_id) references public.sl_members on delete cascade
);
create index sl_totals_date on public.sl_totals(group_id,day);
create table public.sl_live (
 group_id uuid not null,
 user_id uuid not null,
 active boolean not null,
 subject text check(length(subject)<=160),
 elapsed integer not null check(elapsed between 0 and 90000),
 updated_at timestamptz not null default now(),
 primary key(group_id,user_id),
 foreign key(group_id,user_id) references public.sl_members on delete cascade
);
create table public.sl_messages (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.sl_groups on delete cascade,
 user_id uuid not null references auth.users on delete cascade,
 text text not null check(length(btrim(text)) between 1 and 1000),
 created_at timestamptz not null default now()
);
create index sl_messages_recent on public.sl_messages(group_id,created_at desc);
create table public.sl_backups (
 user_id uuid primary key references auth.users on delete cascade,
 payload jsonb not null check(jsonb_typeof(payload)='object' AND octet_length(payload::text)<=33554432)
);

alter table public.sl_groups enable row level security;
alter table public.sl_group_codes enable row level security;
alter table public.sl_members enable row level security;
alter table public.sl_totals enable row level security;
alter table public.sl_live enable row level security;
alter table public.sl_messages enable row level security;
alter table public.sl_backups enable row level security;

create function public.sl_is_member(group_key uuid) returns boolean
language sql stable security definer set search_path = ''
as $$select exists(select 1 from public.sl_members m where m.group_id=group_key and m.user_id=auth.uid())$$;

create policy groups_read on public.sl_groups for select to authenticated using (public or public.sl_is_member(id));
create policy members_read on public.sl_members for select to authenticated using (public.sl_is_member(group_id));
create policy totals_read on public.sl_totals for select to authenticated using (public.sl_is_member(group_id));
create policy totals_insert on public.sl_totals for insert to authenticated with check (
 user_id=auth.uid() and day between current_date-32 and current_date+1 and exists(
 select 1 from public.sl_members m where m.group_id=sl_totals.group_id and m.user_id=auth.uid() and m.share_totals));
create policy totals_update on public.sl_totals for update to authenticated using (user_id=auth.uid()) with check (
 user_id=auth.uid() and day between current_date-32 and current_date+1 and exists(
 select 1 from public.sl_members m where m.group_id=sl_totals.group_id and m.user_id=auth.uid() and m.share_totals));
create policy presence_read on public.sl_live for select to authenticated using (public.sl_is_member(group_id));
create policy messages_read on public.sl_messages for select to authenticated using (public.sl_is_member(group_id));
create policy messages_send on public.sl_messages for insert to authenticated with check(user_id=auth.uid() and public.sl_is_member(group_id));
create policy backup_owner on public.sl_backups for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

revoke all on public.sl_groups,public.sl_group_codes,public.sl_members,public.sl_totals,public.sl_live,public.sl_messages,public.sl_backups from anon,authenticated;
grant select on public.sl_groups,public.sl_members,public.sl_totals,public.sl_live,public.sl_messages to authenticated;
grant insert,update on public.sl_totals to authenticated;
grant insert(group_id,user_id,text) on public.sl_messages to authenticated;
grant select,insert,update,delete on public.sl_backups to authenticated;

create function public.sl_create_group(group_name text,is_public boolean,goal integer) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare group_key uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 insert into public.sl_groups(owner,name,public,goal_minutes) values(auth.uid(),group_name,is_public,goal) returning id into group_key;
 insert into public.sl_group_codes(group_id) values(group_key);
 insert into public.sl_members(group_id,user_id) values(group_key,auth.uid());
 return group_key;
end $$;

create function public.sl_join_group(join_key text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare group_key uuid;
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 select id into group_key from public.sl_groups where id::text=join_key and public;
 if group_key is null then
   select group_id into group_key from public.sl_group_codes where code::text=join_key;
 end if;
 if group_key is null then raise exception 'Group or invite code unavailable'; end if;
 insert into public.sl_members(group_id,user_id) values(group_key,auth.uid()) on conflict do nothing;
 return group_key;
end $$;
create function public.sl_invite(group_key uuid) returns uuid
language sql stable security definer set search_path = ''
as $$select c.code from public.sl_group_codes c join public.sl_groups g on g.id=c.group_id where c.group_id=group_key and g.owner=auth.uid()$$;
create function public.sl_leave(group_key uuid) returns void
language sql security definer set search_path = ''
as $$delete from public.sl_members where group_id=group_key and user_id=auth.uid()$$;
create function public.sl_set_sharing(group_key uuid,member_name text,totals boolean,live boolean,subjects boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
 update public.sl_members set display_name=member_name,share_totals=totals,share_live=live,share_subject=live and subjects where group_id=group_key and user_id=auth.uid();
 if not found then raise exception 'Group membership required'; end if;
 if not totals then delete from public.sl_totals where group_id=group_key and user_id=auth.uid(); end if;
 if not live then delete from public.sl_live where group_id=group_key and user_id=auth.uid();
 elsif not subjects then update public.sl_live set subject=null where group_id=group_key and user_id=auth.uid(); end if;
end $$;
create function public.sl_heartbeat(group_key uuid,is_active boolean,subject_name text,elapsed_seconds integer) returns void
language sql security definer set search_path = ''
as $$
 insert into public.sl_live(group_id,user_id,active,subject,elapsed,updated_at)
 select group_key,auth.uid(),is_active,case when share_subject and is_active then subject_name end,
 case when is_active then greatest(0,least(90000,elapsed_seconds)) else 0 end,now()
 from public.sl_members where group_id=group_key and user_id=auth.uid() and share_live
 on conflict(group_id,user_id) do update set active=excluded.active,subject=excluded.subject,elapsed=excluded.elapsed,updated_at=now()
$$;

revoke execute on function public.sl_is_member(uuid),public.sl_create_group(text,boolean,integer),public.sl_join_group(text),public.sl_invite(uuid),public.sl_leave(uuid),public.sl_set_sharing(uuid,text,boolean,boolean,boolean),public.sl_heartbeat(uuid,boolean,text,integer) from public,anon;
grant execute on function public.sl_is_member(uuid),public.sl_create_group(text,boolean,integer),public.sl_join_group(text),public.sl_invite(uuid),public.sl_leave(uuid),public.sl_set_sharing(uuid,text,boolean,boolean,boolean),public.sl_heartbeat(uuid,boolean,text,integer) to authenticated;
alter publication supabase_realtime add table public.sl_members,public.sl_live,public.sl_totals,public.sl_messages;
commit;

