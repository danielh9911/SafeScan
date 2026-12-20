-- Creates tables for Supabase databases

-- Creates user ID to save preferences and history if you close tab
create table preferences (
  visitor_id text primary key,
  avoid_list text[] not null default '{}'
);

-- History Page Database
create table scans (
  id bigint generated always as identity primary key,
  visitor_id text,
  product_name text,
  flagged text[] not null default '{}',
  is_safe boolean not null,
  barcode text not null,
  scanned_at timestamptz not null default now()
);

create index scans_visitor_id_idx on scans (visitor_id, scanned_at desc);

-- Database security
alter table preferences enable row level security;
alter table scans enable row level security;