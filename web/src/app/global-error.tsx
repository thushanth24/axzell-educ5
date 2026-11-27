"use client";

import { ErrorState } from "@/components/ui/states";
import { ta } from "@/constants/tamil";
import "./globals.css";

export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="ta-LK"><head><title>{ta.error}</title></head><body>
    <main className="shell subpage narrow"><ErrorState retry={reset} /></main>
  </body></html>;
}
