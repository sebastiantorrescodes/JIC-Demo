-- Slate demo schema. Run once in the Supabase SQL editor, then `python seed.py`.
-- The backend uses the service-role key (bypasses RLS). RLS is enabled with no
-- policies so the public anon key cannot read anything.

create table if not exists agencies (
  id text primary key,
  name text not null,
  program text not null,
  short text not null,
  description text,
  requested_scopes jsonb not null,
  required_scopes jsonb not null,
  reasons jsonb not null default '{}'
);

create table if not exists data_sources (
  id text primary key,
  name text not null,
  kind text not null,
  provides jsonb not null,
  description text
);

create table if not exists users (
  id uuid primary key,
  email text unique not null,
  password text not null,           -- fictional demo account only
  full_name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists records (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  source_id text not null references data_sources(id),
  scope text not null,
  raw jsonb not null,
  normalized jsonb,
  status text not null default 'unverified',
  verified_at timestamptz
);

create table if not exists link_tokens (
  token text primary key,
  agency_id text not null references agencies(id),
  scopes jsonb not null,
  used boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists consents (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  agency_id text not null references agencies(id),
  scopes jsonb not null,
  status text not null default 'active',
  public_token text unique not null,
  public_token_used boolean not null default false,
  access_count integer not null default 0,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_accessed_at timestamptz
);

create table if not exists access_tokens (
  token text primary key,
  consent_id uuid not null references consents(id) on delete cascade,
  agency_id text not null references agencies(id),
  created_at timestamptz not null default now()
);

create table if not exists applications (
  id uuid primary key,
  user_id uuid references users(id) on delete cascade,
  agency_id text not null references agencies(id),
  consent_id uuid references consents(id) on delete set null,
  confirmation_number text not null,
  status text not null default 'submitted',
  method text not null,
  verified_scopes jsonb not null default '[]',
  uploaded_documents jsonb not null default '[]',
  form jsonb not null default '{}',
  submitted_at timestamptz not null default now()
);

create table if not exists audit_log (
  id uuid primary key,
  user_id uuid references users(id) on delete cascade,
  agency_id text references agencies(id),
  event text not null,
  actor text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Newer Supabase projects don't grant API roles access to new tables automatically.
-- Only the backend's service role gets access; anon/authenticated get none.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

alter table agencies enable row level security;
alter table data_sources enable row level security;
alter table users enable row level security;
alter table records enable row level security;
alter table link_tokens enable row level security;
alter table consents enable row level security;
alter table access_tokens enable row level security;
alter table applications enable row level security;
alter table audit_log enable row level security;
