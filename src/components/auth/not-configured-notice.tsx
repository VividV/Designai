import { Info } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** Shown on auth pages while Supabase credentials are missing. */
export function NotConfiguredNotice() {
  if (isSupabaseConfigured()) return null;
  return (
    <Alert variant="warning" className="mb-6">
      <Info />
      <AlertTitle>Accounts aren’t switched on yet</AlertTitle>
      <AlertDescription>
        This deployment has no authentication service configured, so signing in and creating
        accounts won’t work. An administrator needs to add the Supabase settings.
      </AlertDescription>
    </Alert>
  );
}
