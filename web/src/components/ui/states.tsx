import { CircleAlert, Inbox, LoaderCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ta } from "@/constants/tamil";

function State({ title, children, icon: Icon, role }: { title: string; children?: ReactNode; icon: LucideIcon; role?: "status" | "alert" }) {
  return <div className="state-card panel" role={role}><span className="state-icon"><Icon aria-hidden="true" /></span><h2>{title}</h2>{children}</div>;
}

export function LoadingState() {
  return <State icon={LoaderCircle} title={ta.loading} role="status"><p>{ta.wait}</p></State>;
}

export function EmptyState({ message, children }: { message: string; children?: ReactNode }) {
  return <State icon={Inbox} title={message}>{children}</State>;
}

export function ErrorState({ retry, message = ta.error }: { retry?: () => void; message?: string }) {
  return <State icon={CircleAlert} title={message} role="alert">
    {message === ta.error && <p>{ta.connection}</p>}
    {retry && <button className="button primary" onClick={retry}>{ta.retry}</button>}
  </State>;
}
