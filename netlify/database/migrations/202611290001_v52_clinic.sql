create schema vip52;

create table vip52.settings (
  id integer primary key check (id = 1),
  value jsonb not null default '{}'::jsonb
);
insert into vip52.settings (id) values (1);

create table vip52.enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (length(name) between 2 and 100),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{10,20}$'),
  email text not null check (length(email) <= 254),
  kind text not null check (kind in ('GENERAL','CLINIC','HOME_VISIT','ONLINE')),
  service text not null check (length(service) between 1 and 100),
  preferred_date date,
  locality text not null check (length(locality) <= 150 and (kind <> 'HOME_VISIT' or locality <> '')),
  message text not null check (length(message) <= 500),
  consent boolean not null check (consent),
  consent_version text not null default 'administrative-request-1',
  language text not null check (language in ('en','hi','mr')),
  source text not null check (length(source) <= 200),
  status text not null default 'NEW' check (status in ('NEW','CONTACTED','APPOINTMENT_REQUESTED','CLOSED')),
  next_action text not null default '' check (length(next_action) <= 1000),
  follow_up_at timestamptz,
  idempotency_key uuid not null unique
);
create index on vip52.enquiries (created_at desc);

create table vip52.appointments (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references vip52.enquiries(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  kind text not null check (kind in ('GENERAL','CLINIC','HOME_VISIT','ONLINE')),
  status text not null check (status in ('REQUESTED','PENDING_CONFIRMATION','CONFIRMED','RESCHEDULED','CANCELLED','COMPLETED','NO_SHOW')),
  notes text not null check (length(notes) <= 1000),
  created_at timestamptz not null default now(),
  exclude using gist (tstzrange(starts_at, ends_at, '[)') with &&)
    where (status in ('CONFIRMED','RESCHEDULED'))
);

create table vip52.content (
  slug text not null check (slug ~ '^[a-z0-9/-]{1,100}$'),
  language text not null check (language in ('en','hi','mr')),
  title text not null check (length(title) between 1 and 200),
  body text not null check (length(body) <= 50000),
  published boolean not null default false,
  primary key (slug, language)
);

create table vip52.finance (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('PAYMENT','EXPENSE')),
  amount_paise bigint not null check (amount_paise between 1 and 10000000000),
  description text not null check (length(description) between 1 and 500),
  occurred_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table vip52.audit (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  entity text not null,
  created_at timestamptz not null default now()
);

create function vip52.audit_change() returns trigger language plpgsql as $$
begin
  insert into vip52.audit(action, entity) values (lower(tg_op), tg_table_name);
  return new;
end;
$$;

create trigger audit_settings after update on vip52.settings for each row execute function vip52.audit_change();
create trigger audit_enquiries after insert or update on vip52.enquiries for each row execute function vip52.audit_change();
create trigger audit_appointments after insert or update on vip52.appointments for each row execute function vip52.audit_change();
create trigger audit_content after insert or update on vip52.content for each row execute function vip52.audit_change();
create trigger audit_finance after insert on vip52.finance for each row execute function vip52.audit_change();

create table vip52.submission_limits (
  day date not null,
  fingerprint text not null,
  count integer not null,
  primary key (day, fingerprint)
);
