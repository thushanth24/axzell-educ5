import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { academy } from "@/constants/academy";
import { getAdminAccess } from "@/lib/supabase/admin";
import { adminLogin } from "@/features/admin/actions";
import { ActionForm } from "@/features/admin/form";

export default async function AdminLogin() {
  const access = await getAdminAccess();
  if (access.status === "allowed") redirect("/admin");
  return (
    <main className="admin-login">
      <div className="admin-login-photo">
        <Image src="/images/axzell-study-room.webp" alt="" fill loading="eager" sizes="(max-width: 750px) 0px, 50vw" />
        <Link className="admin-login-brand" href="/">
          <Image src={academy.logo} alt="" width={40} height={40} unoptimized />
          {academy.name}
        </Link>
      </div>
      <div className="admin-login-pane">
        <Link href="/" className="admin-back">Student website</Link>
        <section className="admin-login-card">
          <span className="admin-icon"><ShieldCheck size={24} aria-hidden /></span>
          <h1>Admin sign in</h1>
          <p>Manage student accounts, scholarship quizzes, and Daily Mathematics.</p>
          {access.status === "configuration" ? <p className="admin-notice error" role="alert">Supabase configuration is required to sign in.</p> :
            <ActionForm action={adminLogin}>
              {access.status === "forbidden" && <p className="admin-notice error">This account does not have administrator access.</p>}
              {access.status === "unavailable" && <p className="admin-notice error">Admin access is temporarily unavailable.</p>}
              <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
              <label>Password<input name="password" type="password" autoComplete="current-password" maxLength={256} required /></label>
              <button className="admin-button" type="submit">Sign in</button>
            </ActionForm>}
        </section>
      </div>
    </main>
  );
}
