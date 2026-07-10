import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listProjects from "./tools/list-projects";
import getProject from "./tools/get-project";
import listUpdates from "./tools/list-updates";

// Direct supabase.co issuer is required; SUPABASE_URL may be the Lovable Cloud proxy.
const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "kl-control-mcp",
  title: "KL Control",
  version: "0.1.0",
  instructions:
    "Read-only access to KL Control projects, stages and updates for the signed-in user. Use list_projects to browse, get_project for details, and list_updates for the activity feed. All calls respect Row-Level Security.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listProjects, getProject, listUpdates],
});