// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/akun",
      hooks: {
        session: {
          create: {
            // Runs on every sign-in: keeps the user's row for the admin list and applies a
            // pending admin invitation. Both are optional, so a failure never blocks sign-in.
            before: async ({ user }) => {
              try {
                const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
                const { error } = await supabaseAdmin.from("memberships").upsert(
                  {
                    user_id: user.id,
                    ...(user.name ? { name: user.name } : {}),
                    ...(user.email ? { email: user.email } : {}),
                  },
                  { onConflict: "user_id" },
                );
                if (error) console.error("Could not save the user's membership row", error);

                const email = user.email?.trim().toLowerCase();
                if (!email) return;
                const { data: invite, error: inviteError } = await supabaseAdmin
                  .from("admin_invitations")
                  .select("id, role")
                  .eq("email", email)
                  .is("used_at", null)
                  .maybeSingle();
                if (inviteError) console.error("Could not read admin invitations", inviteError);
                if (!invite) return;
                const { error: roleError } = await supabaseAdmin
                  .from("user_roles")
                  .upsert(
                    { user_id: user.id, role: invite.role },
                    { onConflict: "user_id,role", ignoreDuplicates: true },
                  );
                if (roleError) {
                  console.error("Could not grant the invited role", roleError);
                  return;
                }
                await supabaseAdmin
                  .from("admin_invitations")
                  .update({ used_at: new Date().toISOString() })
                  .eq("id", invite.id);
              } catch (error) {
                console.error("Sign-in hook failed", error);
              }
            },
          },
        },
      },
    });
  }
  return instance;
}
