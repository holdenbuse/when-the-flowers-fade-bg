-- Authoritative session tables for When the Flowers Fade.
-- Direct writes from anon and authenticated roles are revoked.
-- The Next.js server applies rules, then commits through private.save_bucket.

create schema if not exists private;

create table if not exists public.sessions (
  id text primary key,
  join_code text not null unique,
  seed text not null,
  rng_state jsonb not null,
  settings jsonb,
  status text not null,
  paused boolean not null default false,
  round integer not null,
  phase text not null,
  revision integer not null,
  content_version integer not null,
  generator_version integer not null,
  config jsonb,
  pending_room_loss jsonb,
  outcome jsonb,
  summons_this_round integer not null default 0,
  private_state jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.memberships (
  session_id text not null references public.sessions(id) on delete cascade,
  auth_user_id text not null,
  player_id text,
  role text not null,
  is_host boolean not null default false,
  recovery_hash text not null,
  last_seen timestamptz not null,
  display_name text not null,
  skip_until_seen boolean not null default false,
  primary key (session_id, auth_user_id)
);

create table if not exists public.players (
  session_id text not null references public.sessions(id) on delete cascade,
  id text not null,
  character_id text,
  ready boolean not null,
  phase_ready boolean not null,
  hp integer not null,
  max_hp integer not null,
  ward integer not null,
  ap integer not null,
  mana integer not null,
  essence integer not null,
  counters jsonb not null,
  notes text not null,
  room_id text,
  downed boolean not null,
  primary key (session_id, id)
);

create unique index if not exists players_one_character
  on public.players (session_id, character_id)
  where character_id is not null;

create table if not exists public.rooms (
  session_id text not null references public.sessions(id) on delete cascade,
  id text not null,
  template_id text not null,
  template_name text not null,
  theme text not null,
  x integer not null,
  y integer not null,
  discovery text not null,
  restore_status text not null,
  is_entrance boolean not null,
  is_library boolean not null,
  is_final boolean not null,
  hidden_contents jsonb not null,
  primary key (session_id, id)
);

create table if not exists public.edges (
  session_id text not null references public.sessions(id) on delete cascade,
  a text not null,
  b text not null,
  primary key (session_id, a, b)
);

create table if not exists public.enemy_instances (
  session_id text not null references public.sessions(id) on delete cascade,
  id text not null,
  definition_id text not null,
  name text not null,
  family text not null,
  art_key text not null,
  blurb text not null,
  room_id text not null,
  hp integer not null,
  max_hp integer not null,
  ward integer not null,
  marks integer not null,
  growth integer not null,
  resonance integer not null,
  radiance integer not null,
  effects jsonb not null,
  defeated boolean not null,
  boss boolean not null,
  phase_id text,
  phase_label text,
  passive_text text,
  transition_note text,
  last_action_id text,
  primary key (session_id, id)
);

create table if not exists public.intentions (
  session_id text not null references public.sessions(id) on delete cascade,
  id text not null,
  round integer not null,
  sort_order integer not null,
  enemy_instance_id text not null,
  action_id text not null,
  body text not null,
  target_label text not null,
  fallback_text text not null,
  dependency_note text,
  resolution text not null,
  confirmed_by jsonb not null,
  duration_text text,
  target_player_ids jsonb not null,
  target_enemy_id text,
  fizzle boolean not null,
  primary key (session_id, id)
);

create table if not exists public.treasures (
  session_id text not null references public.sessions(id) on delete cascade,
  id text not null,
  room_id text not null,
  name text not null,
  tier text not null,
  instruction text not null,
  claimed boolean not null,
  primary key (session_id, id)
);

create table if not exists public.action_log (
  session_id text not null references public.sessions(id) on delete cascade,
  id text not null,
  command_id text not null,
  actor_name text not null,
  summary text not null,
  revision integer not null,
  reversible boolean not null,
  created_at timestamptz not null,
  primary key (session_id, id)
);

create table if not exists public.applied_commands (
  session_id text not null references public.sessions(id) on delete cascade,
  command_id text not null,
  payload_hash text not null,
  revision integer not null,
  primary key (session_id, command_id)
);

create table if not exists public.session_public_snapshots (
  session_id text primary key references public.sessions(id) on delete cascade,
  revision integer not null,
  body jsonb not null
);

create table if not exists public.rate_limits (
  bucket text primary key,
  hit_count integer not null,
  reset_at timestamptz not null
);

create table if not exists public.session_backups (
  id text primary key,
  session_id text not null references public.sessions(id) on delete cascade,
  host_auth_user_id text not null,
  state jsonb not null
);

alter table public.sessions enable row level security;
alter table public.memberships enable row level security;
alter table public.players enable row level security;
alter table public.rooms enable row level security;
alter table public.edges enable row level security;
alter table public.enemy_instances enable row level security;
alter table public.intentions enable row level security;
alter table public.treasures enable row level security;
alter table public.action_log enable row level security;
alter table public.applied_commands enable row level security;
alter table public.session_public_snapshots enable row level security;
alter table public.rate_limits enable row level security;
alter table public.session_backups enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.session_public_snapshots to authenticated;

drop policy if exists members_read_snapshot on public.session_public_snapshots;
create policy members_read_snapshot on public.session_public_snapshots
  for select to authenticated
  using (
    exists (
      select 1 from public.memberships member
      where member.session_id = session_public_snapshots.session_id
        and member.auth_user_id = auth.uid()::text
    )
  );

create or replace function private.save_bucket(patch jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, private
as $$
declare
  sid text := patch->'state'->>'id';
  expected integer := (patch->>'expectedRevision')::integer;
  current_revision integer;
  existing_hash text;
begin
  select revision into current_revision from public.sessions where id = sid for update;
  if current_revision is null then
    insert into public.sessions (
      id, join_code, seed, rng_state, settings, status, paused, round, phase, revision,
      content_version, generator_version, config, pending_room_loss, outcome, summons_this_round, private_state
    ) values (
      sid,
      patch->'state'->>'joinCode',
      patch->'state'->>'seed',
      patch->'state'->'rng',
      patch->'state'->'settings',
      patch->'state'->>'status',
      (patch->'state'->>'paused')::boolean,
      (patch->'state'->>'round')::integer,
      patch->'state'->>'phase',
      (patch->'state'->>'revision')::integer,
      (patch->'state'->>'contentVersion')::integer,
      (patch->'state'->>'generatorVersion')::integer,
      patch->'state'->'config',
      patch->'state'->'pendingRoomLoss',
      patch->'state'->'outcome',
      (patch->'state'->>'summonsThisRound')::integer,
      patch->'state'
    );
  else
    if coalesce(patch->>'commandId', '') <> '' then
      select payload_hash into existing_hash
      from public.applied_commands
      where session_id = sid and command_id = patch->>'commandId';
      if existing_hash is not null and existing_hash <> patch->>'payloadHash' then
        raise exception 'command_id_reused';
      end if;
      if existing_hash is null and current_revision <> expected then
        raise exception 'revision_conflict';
      end if;
    end if;
    update public.sessions set
      join_code = patch->'state'->>'joinCode',
      seed = patch->'state'->>'seed',
      rng_state = patch->'state'->'rng',
      settings = patch->'state'->'settings',
      status = patch->'state'->>'status',
      paused = (patch->'state'->>'paused')::boolean,
      round = (patch->'state'->>'round')::integer,
      phase = patch->'state'->>'phase',
      revision = (patch->'state'->>'revision')::integer,
      content_version = (patch->'state'->>'contentVersion')::integer,
      generator_version = (patch->'state'->>'generatorVersion')::integer,
      config = patch->'state'->'config',
      pending_room_loss = patch->'state'->'pendingRoomLoss',
      outcome = patch->'state'->'outcome',
      summons_this_round = (patch->'state'->>'summonsThisRound')::integer,
      private_state = patch->'state'
    where id = sid;
  end if;

  delete from public.memberships where session_id = sid;
  insert into public.memberships (session_id, auth_user_id, player_id, role, is_host, recovery_hash, last_seen, display_name, skip_until_seen)
  select sid, m->>'authUserId', m->>'playerId', m->>'role', (m->>'isHost')::boolean, m->>'recoveryHash', (m->>'lastSeen')::timestamptz, m->>'displayName', (m->>'skipUntilSeen')::boolean
  from jsonb_array_elements(patch->'state'->'memberships') m;

  delete from public.players where session_id = sid;
  insert into public.players (session_id, id, character_id, ready, phase_ready, hp, max_hp, ward, ap, mana, essence, counters, notes, room_id, downed)
  select sid, p->>'id', p->>'characterId', (p->>'ready')::boolean, (p->>'phaseReady')::boolean, (p->>'hp')::integer, (p->>'maxHp')::integer, (p->>'ward')::integer, (p->>'ap')::integer, (p->>'mana')::integer, (p->>'essence')::integer, coalesce(p->'counters', '{}'::jsonb), coalesce(p->>'notes', ''), p->>'roomId', (p->>'downed')::boolean
  from jsonb_array_elements(patch->'state'->'players') p;

  delete from public.rooms where session_id = sid;
  insert into public.rooms (session_id, id, template_id, template_name, theme, x, y, discovery, restore_status, is_entrance, is_library, is_final, hidden_contents)
  select sid, r->>'id', r->>'templateId', r->>'templateName', r->>'theme', (r->>'x')::integer, (r->>'y')::integer, r->>'discovery', r->>'restoreStatus', (r->>'isEntrance')::boolean, (r->>'isLibrary')::boolean, (r->>'isFinal')::boolean, r->'hidden'
  from jsonb_array_elements(coalesce(patch->'state'->'rooms', '[]'::jsonb)) r;

  delete from public.edges where session_id = sid;
  insert into public.edges (session_id, a, b)
  select sid, e->>'a', e->>'b'
  from jsonb_array_elements(coalesce(patch->'state'->'edges', '[]'::jsonb)) e;

  delete from public.enemy_instances where session_id = sid;
  insert into public.enemy_instances (session_id, id, definition_id, name, family, art_key, blurb, room_id, hp, max_hp, ward, marks, growth, resonance, radiance, effects, defeated, boss, phase_id, phase_label, passive_text, transition_note, last_action_id)
  select sid, n->>'id', n->>'definitionId', n->>'name', n->>'family', n->>'artKey', n->>'blurb', n->>'roomId', (n->>'hp')::integer, (n->>'maxHp')::integer, (n->>'ward')::integer, (n->>'marks')::integer, (n->>'growth')::integer, (n->>'resonance')::integer, (n->>'radiance')::integer, coalesce(n->'effects', '[]'::jsonb), (n->>'defeated')::boolean, (n->>'boss')::boolean, n->>'phaseId', n->>'phaseLabel', n->>'passiveText', n->>'transitionNote', n->>'lastActionId'
  from jsonb_array_elements(coalesce(patch->'state'->'enemies', '[]'::jsonb)) n;

  delete from public.intentions where session_id = sid;
  insert into public.intentions (session_id, id, round, sort_order, enemy_instance_id, action_id, body, target_label, fallback_text, dependency_note, resolution, confirmed_by, duration_text, target_player_ids, target_enemy_id, fizzle)
  select sid, i->>'id', (i->>'round')::integer, (i->>'order')::integer, i->>'enemyInstanceId', i->>'actionId', i->>'text', coalesce(i->>'targetLabel', ''), i->>'fallbackText', i->>'dependencyNote', i->>'resolution', coalesce(i->'confirmedBy', '[]'::jsonb), i->>'durationText', coalesce(i->'targetPlayerIds', '[]'::jsonb), i->>'targetEnemyId', (i->>'fizzle')::boolean
  from jsonb_array_elements(coalesce(patch->'state'->'intentions', '[]'::jsonb)) i;

  delete from public.treasures where session_id = sid;
  insert into public.treasures (session_id, id, room_id, name, tier, instruction, claimed)
  select sid, t->>'id', t->>'roomId', t->>'name', t->>'tier', t->>'instruction', (t->>'claimed')::boolean
  from jsonb_array_elements(coalesce(patch->'state'->'treasures', '[]'::jsonb)) t;

  delete from public.action_log where session_id = sid;
  insert into public.action_log (session_id, id, command_id, actor_name, summary, revision, reversible, created_at)
  select sid, l->>'id', coalesce(l->>'commandId', ''), l->>'actorName', l->>'summary', (l->>'revision')::integer, (l->>'reversible')::boolean, (l->>'at')::timestamptz
  from jsonb_array_elements(coalesce(patch->'state'->'log', '[]'::jsonb)) l;

  if coalesce(patch->>'commandId', '') <> '' then
    insert into public.applied_commands (session_id, command_id, payload_hash, revision)
    values (sid, patch->>'commandId', patch->>'payloadHash', (patch->'state'->>'revision')::integer)
    on conflict (session_id, command_id) do nothing;
  end if;

  insert into public.session_public_snapshots (session_id, revision, body)
  values (sid, (patch->'snapshot'->>'revision')::integer, patch->'snapshot')
  on conflict (session_id) do update set revision = excluded.revision, body = excluded.body;

  return patch->'snapshot';
end;
$$;

revoke all on function private.save_bucket(jsonb) from public, anon, authenticated;
