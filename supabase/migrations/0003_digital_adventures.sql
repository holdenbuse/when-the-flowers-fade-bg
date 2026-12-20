-- Private game snapshots. Run after 0002, before starting a database-backed server.
create table if not exists memories.digital_adventures (
  id text primary key,
  owners text[] not null,
  snapshot jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists digital_adventures_owners on memories.digital_adventures using gin (owners);
alter table memories.digital_adventures enable row level security;
revoke all on memories.digital_adventures from public;
