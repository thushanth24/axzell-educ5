"use client";

import { Header } from "@/features/admin/ui";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <>
      <Header title="The workspace couldn’t load" description="Check the connection and try again." />
      <button className="admin-button" type="button" onClick={reset}>Try again</button>
    </>
  );
}
