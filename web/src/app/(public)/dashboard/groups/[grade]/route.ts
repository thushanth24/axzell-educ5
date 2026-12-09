import { NextResponse } from "next/server";
import { parseGrade } from "@/constants/grades";
import { whatsappGroupInvites } from "@/constants/whatsapp-groups";

export async function GET(_request: Request, { params }: RouteContext<"/dashboard/groups/[grade]">) {
  const grade = parseGrade((await params).grade);
  if (!grade) return new Response("Group not found", { status: 404 });

  return NextResponse.redirect(whatsappGroupInvites[grade], {
    headers: { "Cache-Control": "private, no-store" },
  });
}
