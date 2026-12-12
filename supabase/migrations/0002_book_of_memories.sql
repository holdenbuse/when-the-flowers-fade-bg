-- Book of Memories. The Next.js server is the only writer.
-- Permanent profiles, credentials, awards, and lobbies live here, not in an adventure session.

create schema if not exists memories;

create table if not exists memories.profiles (
  id uuid primary key,
  public_code text not null unique,
  display_name text not null,
  created_at timestamptz not null,
  deleted_at timestamptz,
  account_xp numeric(40, 0) not null default 0,
  peak_level integer not null default 1,
  preferences jsonb not null default '{}'::jsonb,
  equipped jsonb not null default '{}'::jsonb,
  lifetime jsonb not null default '{}'::jsonb,
  document jsonb not null
);

create table if not exists memories.devices (
  id uuid primary key,
  secret_hash text not null unique,
  label text not null,
  created_at timestamptz not null,
  last_seen_at timestamptz not null,
  revoked_at timestamptz,
  document jsonb not null
);

create table if not exists memories.device_profiles (
  device_id uuid not null references memories.devices(id) on delete cascade,
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  linked_at timestamptz not null,
  primary key (device_id, profile_id)
);

create table if not exists memories.recovery_credentials (
  id uuid primary key,
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  lookup_hash text not null unique,
  secret_hash text not null,
  created_at timestamptz not null,
  revoked_at timestamptz,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  document jsonb not null
);

create table if not exists memories.transfer_codes (
  id uuid primary key,
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  lookup_hash text not null unique,
  secret_hash text not null,
  created_at timestamptz not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by_device uuid,
  document jsonb not null
);

create table if not exists memories.mastery (
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  character_id text not null,
  xp numeric(40, 0) not null default 0,
  peak_level integer not null default 1,
  stats jsonb not null default '{}'::jsonb,
  primary key (profile_id, character_id)
);

create table if not exists memories.awards (
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  award_id text not null,
  session_key text not null,
  kind text not null,
  account_xp numeric(40, 0) not null,
  document jsonb not null,
  created_at timestamptz not null,
  primary key (profile_id, award_id)
);

create table if not exists memories.achievements (
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  achievement_id text not null,
  progress jsonb not null,
  completed_at timestamptz,
  ruleset_version text not null,
  primary key (profile_id, achievement_id)
);

create table if not exists memories.cosmetics (
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  cosmetic_id text not null,
  unlocked_at timestamptz not null,
  source text not null,
  primary key (profile_id, cosmetic_id)
);

create table if not exists memories.discoveries (
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  category text not null,
  entry_id text not null,
  discovered_at timestamptz not null,
  ruleset_version text not null,
  primary key (profile_id, category, entry_id)
);

create table if not exists memories.adventures (
  profile_id uuid not null references memories.profiles(id) on delete cascade,
  session_key text not null,
  session_id text not null,
  outcome text not null,
  started_at timestamptz,
  completed_at timestamptz,
  ruleset_version text not null,
  document jsonb not null,
  primary key (profile_id, session_key)
);

create table if not exists memories.lobbies (
  id uuid primary key,
  code text not null unique,
  host_profile_id uuid not null references memories.profiles(id),
  status text not null,
  revision integer not null,
  game_id text,
  document jsonb not null
);

create table if not exists memories.ledgers (
  session_id text primary key,
  document jsonb not null
);

create table if not exists memories.assignments (
  id uuid primary key,
  session_id text not null,
  profile_id uuid not null,
  character_id text not null,
  seat_id text not null,
  started_at timestamptz not null,
  ended_at timestamptz
);

create table if not exists memories.rate_limits (
  bucket text primary key,
  hit_count integer not null,
  reset_at timestamptz not null
);

create index if not exists memories_awards_session on memories.awards (profile_id, session_key);
create index if not exists memories_adventures_profile on memories.adventures (profile_id, completed_at desc);

alter table memories.profiles enable row level security;
alter table memories.devices enable row level security;
alter table memories.device_profiles enable row level security;
alter table memories.recovery_credentials enable row level security;
alter table memories.transfer_codes enable row level security;
alter table memories.mastery enable row level security;
alter table memories.awards enable row level security;
alter table memories.achievements enable row level security;
alter table memories.cosmetics enable row level security;
alter table memories.discoveries enable row level security;
alter table memories.adventures enable row level security;
alter table memories.lobbies enable row level security;
alter table memories.ledgers enable row level security;
alter table memories.assignments enable row level security;
alter table memories.rate_limits enable row level security;

revoke all on all tables in schema memories from public, anon, authenticated;
