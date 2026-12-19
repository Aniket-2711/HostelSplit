
import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";

import Shell from "../components/Shell";
import Home from "../components/Home";

export const instant = false;

export default async function Dashboard() {
  const supabase = await createClient();

  // Verify the user's authentication session on the server
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  // Redirect unauthenticated users to the login page
  if (error || !user) {
    redirect("/");
  }

  return <Shell title="Dashboard"><Home /></Shell>;
}
