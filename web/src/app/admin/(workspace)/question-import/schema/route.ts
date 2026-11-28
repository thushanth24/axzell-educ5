import { getAdminAccess } from "@/lib/supabase/admin";
import { questionImportJsonSchemaV1 } from "@/lib/question-bank/schema-v1";

export async function GET() {
  const access = await getAdminAccess();
  if (access.status !== "allowed") {
    const status = access.status === "signed-out" ? 401 : access.status === "forbidden" ? 403 : 503;
    return Response.json(
      { error: "Schema download requires an administrator session." },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
  return new Response(JSON.stringify(questionImportJsonSchemaV1, null, 2), {
    headers: {
      "Content-Type": "application/schema+json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="question-import-schema-v1.json"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
