import type Database from "better-sqlite3";

export type Db = Database.Database;

export interface AdminRow {
  id: number;
  email: string;
  password_hash: string;
  must_change_password: number;
  failed_attempts: number;
  locked_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminIdentity {
  id: number;
  email: string;
}

export interface SessionRow {
  id: string;
  admin_id: number;
  csrf_token: string;
  created_at: string;
  last_seen: string;
  expires_at: string;
}

export interface PasswordResetRow {
  token: string;
  admin_id: number;
  expires_at: string;
  created_at: string;
  used_at: string | null;
}

export interface MediaRow {
  id: number;
  kind: string;
  variants_json: string;
  mime_type: string;
  original_filename: string | null;
  uploaded_at: string;
  uploaded_by_email?: string | null;
  original_path?: string;
}

export interface PublicMedia {
  id: number;
  variants: Record<string, string>;
  mimeType: string;
  filename: string | null;
}

export type NewsStatus =
  | "draft"
  | "scheduled"
  | "published"
  | "withdrawn"
  | "deleted";

export interface NewsRow {
  id: number;
  slug: string;
  title: string;
  tag: string;
  short: string;
  long_html: string;
  blocks_json: string | null;
  hero_media_id: number | null;
  status: NewsStatus;
  publish_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SponsorRow {
  id: number;
  name: string;
  tagline: string | null;
  link_url: string;
  logo_media_id: number | null;
  logo_has_own_background: number;
  card_palette: string;
  weight: number;
  status: string;
  active_from: string | null;
  active_until: string | null;
  notes: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface VorstandRow {
  id: number;
  name: string;
  role: string;
  email: string | null;
  phone: string | null;
  portrait_media_id: number | null;
  notes: string | null;
  status: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface TrainingSlotRow {
  id: number;
  group_name: string;
  day: string;
  time_from: string;
  time_to: string;
  trainer: string;
  phone: string;
  visibility: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TrainingSettingsRow {
  banner_message: string | null;
  updated_at: string | null;
}
