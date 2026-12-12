import type { Project } from "@/lib/projects";

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function urlList(value: unknown) {
  if (!Array.isArray(value) || value.length > 12) return null;
  const urls = value.map((entry) => String(entry).trim()).filter(Boolean);
  if (urls.some((url) => url.length > 2048 || !isHttpsUrl(url))) return null;
  return urls;
}

export function parseProjectInput(value: unknown, existingId?: string): Project | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const name = String(input.name || "").trim();
  const tagline = String(input.tagline || "").trim();
  const description = String(input.description || "").trim();
  const stage = String(input.stage || "").trim();
  const imageUrls = urlList(input.imageUrls);
  const videoUrls = urlList(input.videoUrls);
  const socialUrls = urlList(input.socialUrls);
  const sortOrder = Number(input.sortOrder);

  if (
    !name || name.length > 100 ||
    !tagline || tagline.length > 180 ||
    !description || description.length > 4000 ||
    !stage || stage.length > 80 ||
    !imageUrls || !videoUrls || !socialUrls ||
    !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 10000
  ) {
    return null;
  }

  const generatedId = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const id = existingId || generatedId;
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)) return null;

  return {
    id,
    name,
    tagline,
    description,
    stage,
    imageUrls,
    videoUrls,
    socialUrls,
    published: input.published === true,
    sortOrder,
  };
}
