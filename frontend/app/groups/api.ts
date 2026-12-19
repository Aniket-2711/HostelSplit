import { createClient } from "../../lib/supabase/client";
const URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
export async function api(path: string, method = "GET", body?: unknown) {
  const { data } = await createClient().auth.getSession();
  if (!data.session) { location.href = "/"; throw new Error("Please sign in."); }
  const res = await fetch(`${URL}/api/groups${path}`, {
    method,
    headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message);
  return json;
}
