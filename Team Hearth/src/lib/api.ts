// Backend client layer: REST + Socket.IO wiring to the Virtual Office server
import { io, type Socket } from "socket.io-client";
import type { CalendarEvent, PresenceStatus, Project, Role, Task, TeamFile, TeamUser } from "./sample-data";

const TOKEN_KEY = "vo:token";
const HQ_KEY = "vo:hq";
const DEVICE_KEY = "vo:deviceId";

export const DEFAULT_HQ = "https://virtual-office-clean.onrender.com";

export interface SavedCreds {
  hq: string;
  username: string;
  password: string;
}
export function getSavedCreds(): SavedCreds | null {
  try {
    const raw = localStorage.getItem("vo:creds");
    return raw ? (JSON.parse(raw) as SavedCreds) : null;
  } catch {
    return null;
  }
}
export function saveCreds(creds: SavedCreds | null) {
  try {
    if (creds) localStorage.setItem("vo:creds", JSON.stringify(creds));
    else localStorage.removeItem("vo:creds");
  } catch {}
}

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token: string | null) {
  try { if (token) localStorage.setItem(TOKEN_KEY, token); else localStorage.removeItem(TOKEN_KEY); } catch {}
}

export function getApiBase(): string {
  let hq = "";
  try { hq = localStorage.getItem(HQ_KEY) || ""; } catch {}
  if (!hq) hq = window.location.origin;
  return hq.replace(/\/+$/, "");
}
export function setHqAddress(hq: string) {
  try { if (hq) localStorage.setItem(HQ_KEY, hq.replace(/\/+$/, "")); else localStorage.removeItem(HQ_KEY); } catch {}
}

export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = "web_" + (crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36));
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch { return "web_client"; }
}

export function authHeaders(json = true): Record<string, string> {
  const h: Record<string, string> = {};
  const t = getToken();
  if (t) h["Authorization"] = `Bearer ${t}`;
  if (json) h["Content-Type"] = "application/json";
  return h;
}

export async function apiFetch<T = unknown>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${getApiBase()}${path}`, {
    ...opts,
    headers: { ...authHeaders(!(opts.body instanceof FormData)), ...(opts.headers || {}) },
  });
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = (data && typeof data === "object" && "error" in data && (data as { error?: string }).error) || `Request failed (${res.status})`;
    throw new Error(String(msg));
  }
  return data as T;
}

export interface BackendUser {
  id: number;
  username: string;
  avatar?: string;
  role?: string;
  designation?: string;
  status?: string;
  status_message?: string;
  current_project?: string;
  last_seen?: string;
}

export async function loginRequest(username: string, password: string, hq: string): Promise<{ token: string; user: BackendUser }> {
  setHqAddress(hq);
  const desktop = (window as unknown as { electronAPI?: { authenticateHeadquarters?: (username: string, password: string, hq: string) => Promise<{ success: boolean; token?: string; user?: BackendUser; error?: string }> } }).electronAPI;
  if (desktop?.authenticateHeadquarters) {
    const result = await desktop.authenticateHeadquarters(username, password, hq);
    if (!result.success || !result.token || !result.user) throw new Error(result.error || "Invalid credentials");
    setToken(result.token);
    return { token: result.token, user: result.user };
  }
  const res = await fetch(`${getApiBase()}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Invalid credentials");
  setToken(data.token);
  return data;
}

export function connectSocket(extra: Record<string, unknown> = {}): Socket {
  return io(getApiBase(), {
    auth: { token: getToken(), deviceId: getDeviceId(), appVersion: "1.0.0", ...extra },
    transports: ["websocket", "polling"],
  });
}

const AVATAR_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#f43f5e", "#a855f7", "#0ea5e9", "#ec4899"];
export function colorForId(id: string | number): string {
  const s = String(id);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
export function initialsFor(name: string): string {
  const parts = (name || "?").trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
export function normalizeStatus(s?: string): PresenceStatus {
  if (s === "online") return s;
  return "offline";
}
export function toTeamUser(u: BackendUser): TeamUser {
  return {
    id: String(u.id),
    name: u.username,
    designation: u.designation || (u.role === "admin" ? "Admin" : "Member"),
    initials: initialsFor(u.username),
    color: colorForId(u.id),
    status: normalizeStatus(u.status),
    statusMessage: u.status_message || "",
    inCall: false,
    role: (u.role === "admin" ? "admin" : "member") as Role,
    currentApp: u.current_project ? `Working on ${u.current_project}` : undefined,
  };
}

export interface BackendMessage {
  id: number;
  sender_id: number;
  username?: string;
  content: string;
  type?: string;
  recipient_id?: number | null;
  channel?: string | null;
  timestamp?: string;
}

export interface OnlineTime { day: number; week: number; month: number; }
export function fmtDuration(seconds: number): string {
  if (!seconds || seconds < 60) return "< 1m";
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}
export function fmtTime(ts?: string): string {
  if (!ts) return "";
  const d = new Date(ts.includes("T") ? ts : ts.replace(" ", "T") + "Z");
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
export function fmtDate(ts?: string): string {
  if (!ts) return "";
  const d = new Date(ts.includes("T") ? ts : ts.replace(" ", "T") + "Z");
  if (isNaN(d.getTime())) return ts;
  return d.toLocaleDateString("en", { month: "short", day: "numeric" });
}
export function humanSize(bytes?: number): string {
  if (!bytes || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export interface BackendTask {
  id: number;
  title: string;
  description?: string;
  status?: string;
  assignee_id?: number | null;
  due_date?: string;
  priority?: string;
  project_id?: number | null;
  done?: number;
}
const TASK_STATUSES = ["todo", "in_progress", "completed"] as const;
export function toTask(t: BackendTask): Task {
  const status = (TASK_STATUSES as readonly string[]).includes(t.status || "") ? (t.status as Task["status"]) : "todo";
  const pr = (t.priority || "medium").toLowerCase();
  const priority: Task["priority"] = pr === "low" || pr === "high" ? (pr as Task["priority"]) : "medium";
  return {
    id: String(t.id),
    title: t.title,
    description: t.description || "",
    status,
    assigneeId: t.assignee_id != null ? String(t.assignee_id) : "",
    dueDate: t.due_date ? fmtDate(t.due_date) : "",
    priority,
    projectId: t.project_id != null ? String(t.project_id) : undefined,
    comments: [],
  };
}

export interface BackendProject {
  id: number;
  name: string;
  description?: string;
  status?: string;
  owner_id?: number | null;
  owner?: string;
}
const PROJECT_STATUSES = ["planning", "active", "on_hold", "completed"] as const;
export function toProject(p: BackendProject): Project {
  const status = (PROJECT_STATUSES as readonly string[]).includes(p.status || "") ? (p.status as Project["status"]) : "active";
  return {
    id: String(p.id),
    name: p.name,
    description: p.description || "",
    status,
    members: p.owner_id != null ? [String(p.owner_id)] : [],
    progress: 0,
    dueDate: "",
  };
}

export interface BackendEvent {
  id: number;
  title: string;
  date: string;
  time?: string;
  created_by?: number | null;
}
export function toEvent(e: BackendEvent): CalendarEvent {
  return {
    id: String(e.id),
    title: e.title,
    date: e.date,
    time: e.time || "",
    attendees: e.created_by != null ? [String(e.created_by)] : [],
    color: colorForId(e.id),
  };
}

export interface BackendFile {
  id: number;
  uploader_id?: number | null;
  filename: string;
  filepath: string;
  mimetype?: string;
  size?: number;
  created_at?: string;
  timestamp?: string;
  uploader?: string;
}
function kindFromName(name: string, mime = ""): TeamFile["kind"] {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (mime.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg", "fig"].includes(ext)) return "image";
  if (["pdf"].includes(ext)) return "pdf";
  if (["xls", "xlsx", "csv", "sheet"].includes(ext)) return "sheet";
  if (["ppt", "pptx", "key", "slide"].includes(ext)) return "slide";
  if (["doc", "docx", "md", "txt"].includes(ext)) return "doc";
  return "other";
}
export function toFile(f: BackendFile): TeamFile {
  const local = (f.filepath || "").startsWith("/uploads/");
  return {
    id: String(f.id),
    name: f.filename,
    size: humanSize(f.size),
    ownerId: f.uploader_id != null ? String(f.uploader_id) : "",
    source: local ? "local" : "drive",
    modified: fmtDate(f.created_at || f.timestamp),
    kind: kindFromName(f.filename, f.mimetype),
    url: fileUrl(f.filepath),
  };
}
export function fileUrl(filepath: string): string {
  if (/^https?:/i.test(filepath)) return filepath;
  return `${getApiBase()}${filepath}`;
}

// Projects
export interface BackendProjectDetail {
  slug: string;
  name: string;
  description: string;
  url: string;
  files: Record<string, { path: string; content: string; size: number; created_at: string; updated_at: string }>;
  docs: Record<string, string>;
  task_log: Array<{ timestamp: string; agent: string; action: string }>;
  meta: Record<string, any>;
  created_at: string;
  updated_at: string;
}
export async function listProjects(): Promise<BackendProjectDetail[]> {
  return apiFetch<BackendProjectDetail[]>("/api/projects");
}
export async function getProject(slug: string): Promise<BackendProjectDetail> {
  return apiFetch<BackendProjectDetail>(`/api/projects/${slug}`);
}
export interface ProjectCreateRequest { name: string; description?: string; url?: string; }
export async function createProject(data: ProjectCreateRequest): Promise<BackendProjectDetail> {
  return apiFetch<BackendProjectDetail>("/api/projects", { method: "POST", body: JSON.stringify(data) });
}
export interface ProjectUpdateRequest { name?: string; description?: string; url?: string; }
export async function updateProject(slug: string, data: ProjectUpdateRequest): Promise<BackendProjectDetail> {
  return apiFetch<BackendProjectDetail>(`/api/projects/${slug}`, { method: "PATCH", body: JSON.stringify(data) });
}
export async function deleteProject(slug: string): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/api/projects/${slug}`, { method: "DELETE" });
}
export interface ProjectFileTreeEntry { path: string; size: number; modified: string; }
export async function listProjectFiles(slug: string, limit?: number): Promise<ProjectFileTreeEntry[]> {
  const qs = limit ? `?limit=${limit}` : "";
  return apiFetch<ProjectFileTreeEntry[]>(`/api/projects/${slug}/files${qs}`);
}
export async function getProjectFile(slug: string, path: string): Promise<{ content: string }> {
  return apiFetch<{ content: string }>(`/api/projects/${slug}/file?path=${encodeURIComponent(path)}`);
}
export async function uploadProjectFile(slug: string, file: File, path?: string): Promise<{ success: boolean; path: string; size: number }> {
  const form = new FormData();
  form.append("file", file);
  if (path) form.append("path", path);
  const res = await fetch(`${getApiBase()}/api/projects/${slug}/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${getToken() ?? ""}` },
    body: form,
  });
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = (data && typeof data === "object" && "error" in data && (data as { error?: string }).error) || `Request failed (${res.status})`;
    throw new Error(String(msg));
  }
  return data as { success: boolean; path: string; size: number };
}
export async function downloadProjectFile(slug: string, path: string): Promise<Response> {
  const res = await fetch(`${getApiBase()}/api/projects/${slug}/download?path=${encodeURIComponent(path)}`, {
    headers: { Authorization: `Bearer ${getToken() ?? ""}` },
  });
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  return res;
}
export async function deleteProjectFile(slug: string, path: string): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/api/projects/${slug}/file?path=${encodeURIComponent(path)}`, { method: "DELETE" });
}

// Agents
export interface BackendAgent {
  id: string;
  name: string;
  role: string;
  team: string;
  personality: string;
  avatar_config: Record<string, any>;
  ai_provider: string | null;
  ai_model: string | null;
  can_write_files: boolean;
  is_custom: boolean;
  skills: string[];
  mcp_tools: string[];
  memory: Record<string, any>;
  status: string;
  current_task_id: number | null;
  created_at: string;
  updated_at: string;
  tasks_completed: number;
  tasks_failed: number;
  total_api_calls: number;
  estimated_cost: number;
}
export async function listAgents(): Promise<BackendAgent[]> {
  return apiFetch<BackendAgent[]>("/api/agents");
}
export async function getAgent(agentId: string): Promise<any> {
  return apiFetch<any>(`/api/agents/${agentId}`);
}
export interface AgentCreateRequest {
  id: string;
  name: string;
  role: string;
  team: string;
  personality: string;
  avatar_config?: Record<string, any>;
  ai_provider?: string;
  ai_model?: string;
  can_write_files?: boolean;
  skills?: string[];
  mcp_tools?: string[];
}
export async function createAgent(data: AgentCreateRequest): Promise<BackendAgent> {
  return apiFetch<BackendAgent>("/api/agents", { method: "POST", body: JSON.stringify(data) });
}
export interface AgentUpdateRequest {
  name?: string;
  role?: string;
  team?: string;
  personality?: string;
  avatar_config?: Record<string, any>;
  ai_provider?: string;
  ai_model?: string;
  can_write_files?: boolean;
  skills?: string[];
  mcp_tools?: string[];
  status?: string;
}
export async function updateAgent(agentId: string, data: AgentUpdateRequest): Promise<BackendAgent> {
  return apiFetch<BackendAgent>(`/api/agents/${agentId}`, { method: "PATCH", body: JSON.stringify(data) });
}
export async function deleteAgent(agentId: string): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/api/agents/${agentId}`, { method: "DELETE" });
}
export async function pauseAgent(agentId: string): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/api/agents/${agentId}/pause`, { method: "POST" });
}
export async function resumeAgent(agentId: string): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(`/api/agents/${agentId}/resume`, { method: "POST" });
}

// Tasks
export interface BackendTaskDetail {
  id: number;
  agent_id: string;
  kind: string;
  title: string;
  text: string;
  project_slug: string | null;
  status: string;
  assigned_at: string | null;
  started_at: string | null;
  delivered_at: string | null;
  reviewed_at: string | null;
  output: string | null;
  review_score: number | null;
  review_feedback: string | null;
  revision_of: number | null;
  parent_task_id: number | null;
  subtask_ids: number[];
  meta: Record<string, any>;
  created_at: string;
  updated_at: string;
  api_calls: number;
  prompt_tokens: number;
  completion_tokens: number;
  estimated_cost: number;
}
export interface TaskCreateRequest {
  agent_id: string;
  kind: string;
  title: string;
  text: string;
  project_slug?: string;
  meta?: Record<string, any>;
}
export async function listTasks(agentId?: string, status?: string, limit?: number): Promise<BackendTaskDetail[]> {
  const qs = new URLSearchParams();
  if (agentId) qs.set("agent_id", agentId);
  if (status) qs.set("status", status);
  if (limit) qs.set("limit", String(limit));
  return apiFetch<BackendTaskDetail[]>(`/api/tasks${qs.toString() ? "?" + qs.toString() : ""}`);
}
export async function getTask(taskId: number): Promise<BackendTaskDetail> {
  return apiFetch<BackendTaskDetail>(`/api/tasks/${taskId}`);
}
export async function createTask(data: TaskCreateRequest): Promise<BackendTaskDetail> {
  return apiFetch<BackendTaskDetail>("/api/tasks", { method: "POST", body: JSON.stringify(data) });
}
export async function approveTask(taskId: number): Promise<BackendTaskDetail> {
  return apiFetch<BackendTaskDetail>(`/api/tasks/${taskId}/approve`, { method: "POST" });
}
export async function rejectTask(taskId: number, feedback: string): Promise<BackendTaskDetail> {
  return apiFetch<BackendTaskDetail>(`/api/tasks/${taskId}/reject`, { method: "POST", body: JSON.stringify({ feedback }) });
}

// Chat
export async function getAgentChat(agentId: string, limit?: number): Promise<any[]> {
  const qs = limit ? `?limit=${limit}` : "";
  return apiFetch<any[]>(`/api/agents/${agentId}/chat${qs}`);
}
export async function sendAgentChat(agentId: string, text: string): Promise<any> {
  return apiFetch<any>(`/api/agents/${agentId}/chat`, { method: "POST", body: JSON.stringify({ text }) });
}
export async function* streamAgentChat(agentId: string, text: string): AsyncGenerator<string, void> {
  const res = await fetch(`${getApiBase()}/api/agents/${agentId}/chat/stream`, {
    method: "POST",
    headers: { ...authHeaders(false), "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Stream failed (${res.status})`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const payload = line.slice(6);
          try {
            const data = JSON.parse(payload);
            if (data.error) throw new Error(data.error);
            if (data.content) yield data.content;
          } catch { }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

// Settings
export interface BackendSettings {
  ai_providers: Record<string, any>;
  default_provider: string;
  brand_profile: string;
  auto_send: boolean;
  pm_review: boolean;
  coffee_seconds: number;
  parallel_calls: number;
  projects_dir: string;
  session_timeout_hours: number;
  rate_limit_requests: number;
  rate_limit_window_seconds: number;
  updated_at: string;
}
export interface SettingsUpdate { [key: string]: any; }
export async function getSettings(): Promise<BackendSettings> {
  return apiFetch<BackendSettings>("/api/settings");
}
export async function saveSettings(updates: SettingsUpdate): Promise<BackendSettings> {
  return apiFetch<BackendSettings>("/api/settings", { method: "POST", body: JSON.stringify(updates) });
}
export async function testProviderConnection(provider: string): Promise<{ success: boolean; error?: string }> {
  return apiFetch<{ success: boolean; error?: string }>(`/api/test/${provider}`, { method: "POST" });
}
export async function listProviderModels(provider: string): Promise<{ models: string[] }> {
  return apiFetch<{ models: string[] }>(`/api/models?provider=${encodeURIComponent(provider)}`);
}

// Auth
export async function authStatus(): Promise<{ configured: boolean }> {
  return apiFetch<{ configured: boolean }>("/api/auth/status");
}
export async function authSetup(password: string): Promise<{ success: boolean; message: string }> {
  return apiFetch<{ success: boolean; message: string }>("/api/auth/setup", { method: "POST", body: JSON.stringify({ password }) });
}
export async function authChangePassword(password: string): Promise<{ success: boolean; message: string }> {
  return apiFetch<{ success: boolean; message: string }>("/api/auth/change-password", { method: "POST", body: JSON.stringify({ password }) });
}
export async function authLogout(): Promise<{ success: boolean; message: string }> {
  return apiFetch<{ success: boolean; message: string }>("/api/auth/logout", { method: "POST" });
}

// Health
export interface HealthCheck { status: string; checks: Record<string, any>; timestamp: string; }
export async function getHealth(): Promise<HealthCheck> {
  return apiFetch<HealthCheck>("/api/health");
}