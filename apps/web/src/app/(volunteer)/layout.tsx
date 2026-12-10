import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { hasUnreadFromKitchen } from "@/lib/data/messages";
import { loadSessionAccess } from "@/lib/data/session-account";
import { MAIN_CONTENT_ID, SkipLink } from "@/components/skip-link";
import { VolunteerNav } from "./volunteer-nav";
import { VolunteerFooter } from "./volunteer-footer";

export default async function VolunteerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  // The session is a JWT, so it outlives the account it names - someone
  // deleted or archived mid-session would otherwise keep browsing here. Sent
  // via the sign-out route, not straight to /login: the token still reads as
  // signed in, so the proxy would bounce it back here for ever.
  //
  // Asked of whoever the session *belongs to* - the admin, when this is an
  // impersonation - so that deleting the impersonated account doesn't take
  // the admin's own session down with it. This is the likelier of the two
  // routes for it: an impersonated volunteer sits here. See `sessionOwnerId`.
  const access = await loadSessionAccess(session.user);
  if (!access.alive) {
    redirect("/api/auth/session-ended");
  }

  // Staff should use the staff dashboard. The role is the database's, so it
  // agrees with the staff layout's gate even when the token's is stale.
  if (access.role === "COORDINATOR" || access.role === "ADMIN") {
    redirect("/staff/dashboard");
  }
  const user = { ...session.user, role: access.role };
  const unreadMessages = session.user.id
    ? await hasUnreadFromKitchen(session.user.id)
    : false;

  return (
    <div className="flex min-h-dvh flex-col bg-background pb-16 sm:pb-0">
      <SkipLink />
      <VolunteerNav user={user} unreadMessages={unreadMessages} />
      {/* Editorial column on mobile, opening out to the full width on desktop */}
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-5 pt-6 pb-4 outline-none sm:px-8 sm:pt-8"
      >
        {children}
      </main>
      <VolunteerFooter />
    </div>
  );
}
