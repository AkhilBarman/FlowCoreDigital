import { redirect } from "next/navigation";

/** Global cross-tenant leads list was removed from Super Admin nav; use per-organization leads from Manage. */
export default function AdminLeadsRedirectPage() {
  redirect("/admin");
}
