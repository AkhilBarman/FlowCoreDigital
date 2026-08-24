import { syncAppUser } from "@/lib/user-sync";
import { LandingPage } from "@/components/marketing/landing-page";

export const dynamic = "force-dynamic";

/** Always show marketing home — signed-in users choose dashboard from here. */
export default async function HomePage() {
  const user = await syncAppUser();
  return <LandingPage signedIn={Boolean(user)} />;
}
