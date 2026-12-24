import { demoProjects, type Project } from "@/lib/projects";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

type ProjectRow = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  stage: string;
  image_urls: string[] | null;
  video_urls: string[] | null;
  social_urls: string[] | null;
  published: boolean;
  sort_order: number;
};

export function fromProjectRow(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    stage: row.stage,
    imageUrls: row.image_urls || [],
    videoUrls: row.video_urls || [],
    socialUrls: row.social_urls || [],
    published: row.published,
    sortOrder: row.sort_order,
  };
}

export function toProjectRow(project: Project) {
  return {
    id: project.id,
    name: project.name,
    tagline: project.tagline,
    description: project.description,
    stage: project.stage,
    image_urls: project.imageUrls,
    video_urls: project.videoUrls,
    social_urls: project.socialUrls,
    published: project.published,
    sort_order: project.sortOrder,
  };
}

export async function listPublicProjects(): Promise<Project[]> {
  const supabase = createAdminSupabaseClient();
  if (!supabase) return demoProjects.filter((project) => project.published);

  try {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true });

    if (error) {
      console.warn("Public project database unavailable:", error.message);
      return demoProjects.filter((project) => project.published);
    }
    return (data as ProjectRow[]).map(fromProjectRow);
  } catch (error) {
    console.warn(
      "Public project database connection failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return demoProjects.filter((project) => project.published);
  }
}

export async function listAllProjects(): Promise<Project[]> {
  const supabase = createAdminSupabaseClient();
  if (!supabase) throw new Error("Supabase server credentials are not configured.");

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) throw new Error(`Could not load projects: ${error.message}`);
  return (data as ProjectRow[]).map(fromProjectRow);
}
