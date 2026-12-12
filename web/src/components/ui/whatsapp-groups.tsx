import { MessageCircle, ArrowUpRight } from "lucide-react";
import { GRADE_OPTIONS } from "@/constants/grades";
import { whatsappGroupInvites } from "@/constants/whatsapp-groups";
import type { GradeLevel } from "@/types/education";

export function WhatsAppGroups({ viaLogin = false, grade, title }: { viaLogin?: boolean; grade?: GradeLevel; title?: string }) {
  return (
    <section className="whatsapp-groups panel" aria-labelledby="whatsapp-groups-title">
      <div>
        <h2 id="whatsapp-groups-title">{title ?? (viaLogin ? <>Learning is better <em>together.</em></> : "WhatsApp groups")}</h2>
        <p>Join your grade’s WhatsApp group for guidance and updates.</p>
        {viaLogin && <p>Log in with your phone number to open your group.</p>}
      </div>
      <div className="whatsapp-group-links">
        {(grade ? [grade] : GRADE_OPTIONS).map(grade => (
          <a
            className="button secondary"
            href={viaLogin ? `/dashboard/groups/${grade}` : whatsappGroupInvites[grade]}
            target={viaLogin ? undefined : "_blank"}
            rel={viaLogin ? undefined : "noopener noreferrer"}
            key={grade}
          >
            <MessageCircle size={18} aria-hidden="true" />
            Join Grade {grade} WhatsApp group
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  );
}
