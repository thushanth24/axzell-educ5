"use client";

import { useId, useRef, type ReactNode } from "react";
import { ChevronRight, X } from "lucide-react";

export function AdminDialog({ title, trigger, children }: { title: string; trigger?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();

  return (
    <>
      <button
        type="button"
        className={trigger ? "admin-button secondary-action admin-dialog-action" : "admin-dialog-trigger"}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {trigger ?? title}
        <ChevronRight size={16} aria-hidden />
      </button>
      <dialog
        ref={dialog}
        className={trigger ? "admin-dialog admin-dialog-compact" : "admin-dialog"}
        aria-labelledby={headingId}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="admin-dialog-panel">
          <header className="admin-dialog-header">
            <h2 id={headingId}>{title}</h2>
            <button type="button" aria-label="Close dialog" onClick={() => dialog.current?.close()}>
              <X size={21} aria-hidden />
            </button>
          </header>
          <div className="admin-dialog-body">{children}</div>
        </div>
      </dialog>
    </>
  );
}
