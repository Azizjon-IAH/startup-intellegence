"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowLeft, ImagePlus, LogOut, Plus, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Project } from "@/lib/projects";

type Signup = {
  email: string;
  project_id: string | null;
  project_name: string;
  consented_at: string;
  unsubscribed_at: string | null;
};

type FormProject = Omit<Project, "imageUrls" | "videoUrls" | "socialUrls"> & {
  imageUrlsText: string;
  videoUrlsText: string;
  socialUrlsText: string;
};

function emptyProject(): FormProject {
  return {
    id: "",
    name: "",
    tagline: "",
    description: "",
    stage: "In development",
    imageUrlsText: "",
    videoUrlsText: "",
    socialUrlsText: "",
    published: true,
    sortOrder: 10,
  };
}

function toFormProject(project: Project): FormProject {
  return {
    ...project,
    imageUrlsText: project.imageUrls.join("\n"),
    videoUrlsText: project.videoUrls.join("\n"),
    socialUrlsText: project.socialUrls.join("\n"),
  };
}

function lines(value: string) {
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

export function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [signups, setSignups] = useState<Signup[]>([]);
  const [form, setForm] = useState<FormProject>(emptyProject());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedMessage, setSavedMessage] = useState("");
  const [campaignProjectId, setCampaignProjectId] = useState("");
  const [campaignSubject, setCampaignSubject] = useState("");
  const [campaignBody, setCampaignBody] = useState("");
  const [campaignMessage, setCampaignMessage] = useState("");
  const [sendingCampaign, setSendingCampaign] = useState(false);

  const loadDashboard = useCallback(async () => {
    const [projectResponse, signupResponse] = await Promise.all([
      fetch("/api/admin/projects"),
      fetch("/api/admin/signups"),
    ]);
    const projectResult = await projectResponse.json();
    const signupResult = await signupResponse.json();
    if (!projectResponse.ok) throw new Error(projectResult.error || "Could not load projects.");
    if (!signupResponse.ok) throw new Error(signupResult.error || "Could not load sign-ups.");
    setProjects(projectResult.data);
    setCampaignProjectId((current) => (
      projectResult.data.some((project: Project) => project.id === current)
        ? current
        : projectResult.data[0]?.id || ""
    ));
    setSignups(signupResult.data);
  }, []);

  useEffect(() => {
    fetch("/api/admin/session")
      .then((response) => response.json())
      .then(async (result) => {
        setAuthenticated(result.authenticated);
        if (result.authenticated) await loadDashboard();
      })
      .catch(() => setError("Could not verify the admin session."))
      .finally(() => setChecking(false));
  }, [loadDashboard]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "Could not sign in.");
      return;
    }
    setAuthenticated(true);
    setPassword("");
    try {
      await loadDashboard();
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load the dashboard.");
    }
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSavedMessage("");
    const payload = {
      name: form.name,
      tagline: form.tagline,
      description: form.description,
      stage: form.stage,
      imageUrls: lines(form.imageUrlsText),
      videoUrls: lines(form.videoUrlsText),
      socialUrls: lines(form.socialUrlsText),
      published: form.published,
      sortOrder: Number(form.sortOrder),
    };
    try {
      const response = await fetch(editingId ? `/api/admin/projects/${editingId}` : "/api/admin/projects", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save project.");
      setSavedMessage("Project saved.");
      setForm(emptyProject());
      setEditingId(null);
      await loadDashboard();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save project.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProject(project: Project) {
    if (!window.confirm(`Delete "${project.name}"? Email sign-up records will be retained.`)) return;
    setError("");
    const response = await fetch(`/api/admin/projects/${project.id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) {
      setError(result.error || "Could not delete project.");
      return;
    }
    if (editingId === project.id) {
      setEditingId(null);
      setForm(emptyProject());
    }
    await loadDashboard();
  }

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError("");
    const data = new FormData();
    data.set("file", file);
    try {
      const response = await fetch("/api/admin/upload", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not upload image.");
      setForm((current) => ({
        ...current,
        imageUrlsText: [current.imageUrlsText.trim(), result.url].filter(Boolean).join("\n"),
      }));
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function signOut() {
    await fetch("/api/admin/session", { method: "DELETE" });
    setAuthenticated(false);
    setProjects([]);
    setSignups([]);
  }

  async function sendProjectUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCampaignMessage("");
    const recipientCount = signups.filter(
      (signup) => signup.project_id === campaignProjectId && !signup.unsubscribed_at,
    ).length;
    if (!recipientCount) {
      setError("There are no active, opted-in contacts for this project.");
      return;
    }
    if (!window.confirm(`Send this update to ${recipientCount} opted-in contacts for this project?`)) return;

    setSendingCampaign(true);
    try {
      const response = await fetch(`/api/admin/projects/${campaignProjectId}/updates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: campaignSubject, message: campaignBody }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not send project update.");
      setCampaignMessage(result.message);
      setCampaignSubject("");
      setCampaignBody("");
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Could not send project update.");
    } finally {
      setSendingCampaign(false);
    }
  }

  function downloadSignups() {
    const rows = [
      ["Email", "Project", "Consented at", "Unsubscribed"],
      ...signups.map((signup) => [
        signup.email,
        signup.project_name,
        signup.consented_at,
        signup.unsubscribed_at ? "Yes" : "No",
      ]),
    ];
    const csv = rows.map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "iah-project-signups.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (checking) return <main className="admin-page"><p>Checking admin access…</p></main>;

  if (!authenticated) {
    return (
      <main className="admin-page">
        <form className="admin-login admin-panel" onSubmit={signIn}>
          <Link className="admin-back" href="/"><ArrowLeft size={15} /> Back to website</Link>
          <div className="eyebrow">IAH LTD · ADMIN</div>
          <h1>Sign in</h1>
          <p>Manage project profiles, media links and email sign-ups.</p>
          <label htmlFor="admin-password">Admin password</label>
          <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {error && <p className="admin-error" role="alert">{error}</p>}
          <button className="button button-dark" type="submit">Continue</button>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="admin-shell">
        <header className="admin-header">
          <div><div className="eyebrow">IAH LTD · ADMIN</div><h1>Project studio</h1></div>
          <div className="admin-header-actions"><Link className="admin-back" href="/">View website <ArrowLeft size={15} /></Link><button type="button" className="button button-light" onClick={signOut}><LogOut size={15} /> Sign out</button></div>
        </header>
        {error && <p className="admin-error admin-notice" role="alert">{error}</p>}
        <div className="admin-columns">
          <section className="admin-panel">
            <div className="admin-panel-title">
              <div><div className="eyebrow">{editingId ? "Edit project" : "Create project"}</div><h2>{editingId ? form.name : "Project details"}</h2></div>
              {editingId && <button className="button button-light" type="button" onClick={() => { setEditingId(null); setForm(emptyProject()); }}>New project <Plus size={14} /></button>}
            </div>
            <form className="admin-form" onSubmit={saveProject}>
              <div className="admin-form-row">
                <label>Project name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={100} required /></label>
                <label>Stage<input value={form.stage} onChange={(event) => setForm({ ...form, stage: event.target.value })} maxLength={80} required /></label>
              </div>
              <label>Short tagline<input value={form.tagline} onChange={(event) => setForm({ ...form, tagline: event.target.value })} maxLength={180} required /></label>
              <label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={4000} rows={4} required /></label>
              <label>Image URLs <span>One https URL per line</span>
                <textarea value={form.imageUrlsText} onChange={(event) => setForm({ ...form, imageUrlsText: event.target.value })} rows={3} placeholder="Upload an image or paste a public image URL" />
              </label>
              <label className="admin-upload"><span><ImagePlus size={16} /> {uploading ? "Uploading…" : "Upload image (max 8 MB)"}</span><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={(event) => { void uploadImage(event.target.files?.[0]); event.target.value = ""; }} /></label>
              <label>YouTube video URLs <span>One public link per line; supported videos appear embedded</span>
                <textarea value={form.videoUrlsText} onChange={(event) => setForm({ ...form, videoUrlsText: event.target.value })} rows={2} placeholder="https://youtu.be/..." />
              </label>
              <label>Social / project post URLs <span>X and Instagram post links embed when supported; other links are opened directly</span>
                <textarea value={form.socialUrlsText} onChange={(event) => setForm({ ...form, socialUrlsText: event.target.value })} rows={2} placeholder="https://x.com/..." />
              </label>
              <div className="admin-form-row admin-form-bottom">
                <label>Display order<input type="number" min={0} max={10000} value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: Number(event.target.value) })} /></label>
                <label className="admin-publish"><input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} /> Show on public website</label>
              </div>
              <div className="admin-submit-row">
                {savedMessage && <span className="admin-success">{savedMessage}</span>}
                <button className="button button-dark" type="submit" disabled={saving}>{saving ? "Saving…" : "Save project"} <Save size={15} /></button>
              </div>
            </form>
          </section>

          <aside className="admin-side">
            <section className="admin-panel">
              <div className="admin-panel-title"><div><div className="eyebrow">Portfolio</div><h2>{projects.length} projects</h2></div></div>
              <div className="admin-project-list">
                {projects.map((project) => (
                  <article className="admin-project-item" key={project.id}>
                    <div><strong>{project.name}</strong><span>{project.published ? "Published" : "Draft"} · {project.stage}</span></div>
                    <button className="icon-button" type="button" title={`Edit ${project.name}`} onClick={() => { setEditingId(project.id); setForm(toFormProject(project)); setSavedMessage(""); }}><Save size={15} /></button>
                    <button className="icon-button danger-icon" type="button" title={`Delete ${project.name}`} onClick={() => void deleteProject(project)}><Trash2 size={15} /></button>
                  </article>
                ))}
                {projects.length === 0 && <p className="admin-empty">No projects yet. Add one using the form.</p>}
              </div>
            </section>
            <section className="admin-panel">
              <div className="admin-panel-title">
                <div><div className="eyebrow">Email list</div><h2>{signups.length} sign-ups</h2></div>
                <button className="button button-light" type="button" onClick={downloadSignups} disabled={signups.length === 0}>Export CSV</button>
              </div>
              <p className="admin-hint">Only emails submitted with explicit project-update consent are shown. Unsubscribed contacts are marked and should not receive further updates.</p>
              <div className="signup-list">
                {signups.slice(0, 30).map((signup) => (
                  <div className="signup-row" key={`${signup.project_id}-${signup.email}`}>
                    <div><strong>{signup.email}</strong><span>{signup.project_name} · {new Date(signup.consented_at).toLocaleDateString()}</span></div>
                    <span className={signup.unsubscribed_at ? "signup-status unsubscribed" : "signup-status"}>{signup.unsubscribed_at ? "Unsubscribed" : "Opted in"}</span>
                  </div>
                ))}
                {signups.length === 0 && <p className="admin-empty">No email sign-ups yet.</p>}
              </div>
              {signups.length > 30 && <p className="admin-hint">Showing 30 of {signups.length}. Export CSV to view the full list.</p>}
            </section>
            <section className="admin-panel">
              <div className="admin-panel-title">
                <div><div className="eyebrow">Project emails</div><h2>Send an update</h2></div>
              </div>
              <p className="admin-hint">Sends only to active, opted-in contacts for the selected project. Each message includes an unsubscribe link. Maximum 100 recipients per send.</p>
              <form className="admin-form campaign-form" onSubmit={sendProjectUpdate}>
                <label>Project
                  <select value={campaignProjectId} onChange={(event) => setCampaignProjectId(event.target.value)} required>
                    <option value="" disabled>Select a project</option>
                    {projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}
                  </select>
                </label>
                <label>Subject
                  <input value={campaignSubject} onChange={(event) => setCampaignSubject(event.target.value)} maxLength={120} required />
                </label>
                <label>Message
                  <textarea value={campaignBody} onChange={(event) => setCampaignBody(event.target.value)} maxLength={5000} rows={5} required />
                </label>
                <button className="button button-dark" type="submit" disabled={sendingCampaign || !campaignProjectId}>
                  {sendingCampaign ? "Sending…" : "Send project update"}
                </button>
                {campaignMessage && <p className="admin-success" role="status">{campaignMessage}</p>}
              </form>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
