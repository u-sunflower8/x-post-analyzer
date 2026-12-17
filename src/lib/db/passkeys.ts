import { getSql } from "./client";

export type PasskeyRow = {
  id: string;
  public_key: string;
  counter: number;
  transports: string[];
  device_name: string;
  created_at: string;
  last_used_at: string | null;
};

export async function listPasskeys(): Promise<PasskeyRow[]> {
  const sql = getSql();
  const rows = await sql`
    select id, public_key, counter::int as counter, transports, device_name, created_at, last_used_at
    from passkeys order by created_at`;
  return rows as PasskeyRow[];
}

export async function getPasskey(id: string): Promise<PasskeyRow | null> {
  const sql = getSql();
  const rows = (await sql`
    select id, public_key, counter::int as counter, transports, device_name, created_at, last_used_at
    from passkeys where id = ${id}`) as PasskeyRow[];
  return rows[0] ?? null;
}

export async function passkeyExists(id: string): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`select 1 from passkeys where id = ${id}`) as unknown[];
  return rows.length > 0;
}

export async function insertPasskey(input: {
  id: string;
  publicKey: string;
  counter: number;
  transports: string[];
  deviceName: string;
}): Promise<void> {
  const sql = getSql();
  await sql`
    insert into passkeys (id, public_key, counter, transports, device_name)
    values (${input.id}, ${input.publicKey}, ${input.counter}, ${input.transports}, ${input.deviceName})`;
}

export async function markPasskeyUsed(id: string, counter: number): Promise<void> {
  const sql = getSql();
  await sql`update passkeys set counter = ${counter}, last_used_at = now() where id = ${id}`;
}

export async function renamePasskey(id: string, deviceName: string): Promise<void> {
  const sql = getSql();
  await sql`update passkeys set device_name = ${deviceName} where id = ${id}`;
}

export async function deletePasskey(id: string): Promise<void> {
  const sql = getSql();
  await sql`delete from passkeys where id = ${id}`;
}

/** New devices may register with the password until the owner closes enrollment. */
export async function isEnrollmentOpen(): Promise<boolean> {
  const sql = getSql();
  const rows = (await sql`select value from app_settings where key = 'enrollment_open'`) as { value: string }[];
  return rows[0]?.value !== "false";
}

export async function setEnrollmentOpen(open: boolean): Promise<void> {
  const sql = getSql();
  await sql`
    insert into app_settings (key, value) values ('enrollment_open', ${open ? "true" : "false"})
    on conflict (key) do update set value = excluded.value, updated_at = now()`;
}
