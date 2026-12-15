-- Sign-in with passkeys: only devices registered here can open the app.
-- `id` and `public_key` are base64url. See src/lib/auth/ and src/proxy.ts.
create table if not exists passkeys (
  id text primary key,
  public_key text not null,
  counter bigint not null default 0,
  transports text[] not null default '{}',
  device_name text not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

-- Small key/value settings. `enrollment_open` = 'false' stops new devices
-- from registering with the password.
create table if not exists app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
)
