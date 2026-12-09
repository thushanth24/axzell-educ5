"use client";
import { useRouter } from "next/navigation";
import { studentClient } from "@/lib/supabase/student-client";
export function SignOut() {
  const router = useRouter();
  return <button className="home-signout" type="button" onClick={async () => {
    await studentClient().auth.signOut();
    router.replace("/login"); router.refresh();
  }}>Sign out</button>;
}
