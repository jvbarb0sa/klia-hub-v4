import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

function supabaseForUser(ctx: ToolContext) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export default defineTool({
  name: "get_project",
  title: "Get project",
  description: "Fetch a single project with its stages and latest updates. Respects the signed-in user's RLS.",
  inputSchema: {
    project_id: z.string().min(1).describe("The project id."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ project_id }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const sb = supabaseForUser(ctx);
    const [{ data: project, error: pErr }, { data: stages }, { data: updates }] = await Promise.all([
      sb.from("projects").select("*").eq("id", project_id).maybeSingle(),
      sb.from("stages").select("id, name, status, order, progress, start_date, end_date").eq("project_id", project_id).order("order", { ascending: true }),
      sb.from("updates").select("id, title, body, created_at, visibility").eq("project_id", project_id).order("created_at", { ascending: false }).limit(10),
    ]);
    if (pErr) {
      return { content: [{ type: "text", text: pErr.message }], isError: true };
    }
    if (!project) {
      return { content: [{ type: "text", text: "Project not found or not visible to this user." }], isError: true };
    }
    const payload = { project, stages: stages ?? [], recent_updates: updates ?? [] };
    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload,
    };
  },
});