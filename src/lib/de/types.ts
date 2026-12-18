import type { TableIndex } from "@/lib/api";

export type DeProjectStatus = "draft" | "published" | "archived" | string;
export type DeRsvpMode = "whatsapp" | "form" | string;
export type DeGuestStatus = "pending" | "sent" | "confirmed" | "declined" | string;

export type DeFormField = {
  key: string;
  label: string;
  type: "text" | "number" | "email" | "tel";
  required?: boolean;
};

export type DeEditableString = { path: string; value: string };

export type DeProject = {
  pid: string;
  name: string;
  slug: string;
  mode: string;
  status: DeProjectStatus;
  active_from: string | null;
  active_to: string | null;
  max_capacity: number;
  capacity_assigned: number;
  capacity_confirmed: number;
  capacity_remaining: number | null;
  template_pid: string | null;
  document: unknown;
  editable_strings?: DeEditableString[];
  html: string;
  css: string;
  rsvp_mode: DeRsvpMode;
  whatsapp_phone: string | null;
  whatsapp_message: string | null;
  /** Host → guest invite (copy / WA / email). */
  invite_message: string | null;
  form_fields: DeFormField[];
  festivity?: string;
  modules?: Record<string, boolean>;
  public_path: string;
  spa_path: string;
  created_at: string;
  updated_at: string;
};

export type DeTemplate = {
  pid: string;
  name: string;
  description: string | null;
  thumbnail_media_pid: string | null;
  document: unknown;
  /** Detail GET only — agent finds visible copy → document_patch path. */
  editable_strings?: DeEditableString[];
  html: string;
  css: string;
  params_schema: unknown;
  is_active: boolean;
  spa_path: string;
  created_at: string;
  updated_at: string;
};

export type DeGuest = {
  pid: string;
  project_pid: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  quota: number;
  confirmed_count: number;
  invite_token: string;
  invite_path: string | null;
  status: DeGuestStatus;
  last_sent_channel: string | null;
  last_sent_at: string | null;
  answers: unknown;
  confirmed_at: string | null;
  created_at: string;
  updated_at: string;
  whatsapp_url?: string | null;
  invite_url?: string | null;
  invite_text?: string | null;
};

export type DePublicProject = {
  pid: string;
  name: string;
  slug: string;
  html: string;
  css: string;
  document: unknown;
  rsvp_mode: DeRsvpMode;
  whatsapp_phone: string | null;
  whatsapp_message: string | null;
  form_fields: DeFormField[];
  active_from: string | null;
  active_to: string | null;
};

export type DePublicInvite = {
  guest: {
    pid: string;
    name: string;
    email: string | null;
    phone: string | null;
    quota: number;
    confirmed_count: number;
    status: DeGuestStatus;
    answers: unknown;
  };
  project: {
    pid: string;
    name: string;
    slug: string;
    html: string;
    css: string;
    rsvp_mode: DeRsvpMode;
    form_fields: DeFormField[];
    whatsapp_phone: string | null;
    whatsapp_message: string | null;
  };
};

export type DeProjectCreateInput = {
  name: string;
  slug?: string;
  mode?: string;
  status?: string;
  active_from?: string | null;
  active_to?: string | null;
  max_capacity?: number;
  template_pid?: string | null;
  document?: unknown;
  html?: string;
  css?: string;
  rsvp_mode?: string;
  whatsapp_phone?: string | null;
  whatsapp_message?: string | null;
  invite_message?: string | null;
  form_fields?: DeFormField[];
  festivity?: string;
  modules?: Record<string, boolean>;
};

export type DeProjectUpdateInput = Partial<DeProjectCreateInput> & {
  /** Partial InviteDocument merge (server applies + recompiles). */
  document_patch?: Record<string, unknown>;
};

export type DeGuestStatusBucket = {
  guests: number;
  seats: number;
  confirmed_seats: number;
};

export type DeProjectDashboard = {
  project: DeProject;
  metrics: {
    max_capacity: number;
    assigned: number;
    confirmed_seats: number;
    remaining: number | null;
    by_status: {
      confirmed: DeGuestStatusBucket;
      pending: DeGuestStatusBucket;
      sent: DeGuestStatusBucket;
      declined: DeGuestStatusBucket;
    };
  };
  recent_confirmations: Array<{
    pid: string;
    name: string;
    quota: number;
    confirmed_count: number;
    status: string;
    confirmed_at: string | null;
  }>;
};

export type DeTemplateCreateInput = {
  name: string;
  description?: string | null;
  thumbnail_media_pid?: string | null;
  document?: unknown;
  html?: string;
  css?: string;
  params_schema?: unknown;
  is_active?: boolean;
};

export type DeTemplateUpdateInput = Partial<DeTemplateCreateInput> & {
  document_patch?: Record<string, unknown>;
};

export type DeGuestCreateInput = {
  name: string;
  email?: string | null;
  phone?: string | null;
  quota?: number;
};

export type DeGuestUpdateInput = Partial<DeGuestCreateInput>;

export type PaginatedDeProjects = TableIndex<DeProject>;
export type PaginatedDeTemplates = TableIndex<DeTemplate>;
export type PaginatedDeGuests = TableIndex<DeGuest>;

/** Print sheet presets for the guest-table QR poster. */
export type DeAlbumQrFormat = "tarjeta" | "mesa" | "cartel" | "cuadrado";

export type DeAlbumQrDesign = {
  title?: string;
  subtitle?: string;
  bg?: string;
  accent?: string;
  /** Media library image drawn under solid `bg` wash. */
  bg_image_media_pid?: string | null;
  /** 0–100; how strong the photo shows (rest is solid `bg`). Default 55. */
  bg_image_opacity?: number;
  /** Cover zoom ≥1. Default 1. */
  bg_image_zoom?: number;
  /** Horizontal pan −50…50 (% of canvas). */
  bg_image_x?: number;
  /** Vertical pan −50…50 (% of canvas). */
  bg_image_y?: number;
  logo_media_pid?: string | null;
  /** Sheet preset; drives canvas px and layout scale. */
  format?: DeAlbumQrFormat;
  qrSize?: number;
  /** Optional custom text/name badge centered inside the QR. */
  qr_label?: string;
  /** Optional caption under the QR. */
  footer?: string;
  /** Element centers as % of sheet (0–100). Drag in the stage editor. */
  title_x?: number;
  title_y?: number;
  subtitle_x?: number;
  subtitle_y?: number;
  qr_x?: number;
  qr_y?: number;
  footer_x?: number;
  footer_y?: number;
  /** Font scale multipliers (1 = default). */
  title_scale?: number;
  subtitle_scale?: number;
  footer_scale?: number;
  /** Max text box width as % of sheet. Default 85. */
  title_w?: number;
  subtitle_w?: number;
  footer_w?: number;
  /** Soft-hide layers (Supr in editor). */
  hide_title?: boolean;
  hide_subtitle?: boolean;
  hide_footer?: boolean;
  hide_qr?: boolean;
};

export type DeAlbum = {
  pid: string;
  project_pid: string;
  title: string;
  enabled: boolean;
  max_bytes: number;
  used_bytes: number;
  photo_count: number;
  public_token: string;
  public_path: string;
  public_url: string;
  qr_design: DeAlbumQrDesign;
  created_at: string;
  updated_at: string;
};

/** Floor-plan furniture kinds for the seating editor. */
export type DeSeatingItemType = "round" | "rect" | "head" | "bride" | "zone";

/** PNG table-top skin (see `seating-skins.ts`). */
export type DeSeatingSkinId =
  | "round-wood"
  | "round-marble"
  | "round-linen"
  | "round-glass"
  | "rect-oak"
  | "rect-banquet"
  | "bride-sweetheart";

export type DeSeatingItem = {
  id: string;
  type: DeSeatingItemType;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  label: string;
  seats: number;
  /** Optional decorative table image. */
  skin?: DeSeatingSkinId | null;
  /** Guest pid per seat index; null = empty. */
  assignments: (string | null)[];
};

export type DeSeatingLayout = {
  width: number;
  height: number;
  items: DeSeatingItem[];
};

export type DeSeatingPlan = {
  pid: string;
  project_pid: string;
  layout: DeSeatingLayout;
  updated_at: string;
};

export type DeAlbumUpdateInput = {
  title?: string;
  enabled?: boolean;
  max_bytes?: number;
  qr_design?: DeAlbumQrDesign;
  rotate_token?: boolean;
};

export type DeAlbumPhoto = {
  pid: string;
  media_pid: string;
  size_bytes: number;
  uploader_name: string | null;
  url: string;
  created_at: string;
};

export type PaginatedDeAlbumPhotos = TableIndex<DeAlbumPhoto>;

export type DePublicAlbum = {
  title: string;
  project_name: string;
  max_bytes: number;
  used_bytes: number;
  photo_count: number;
  remaining_bytes: number;
};

export type DePublicAlbumPayload = {
  album: DePublicAlbum;
  photos: DeAlbumPhoto[];
  meta: {
    page: number;
    per_page: number;
    total_items: number;
    total_pages: number;
  };
};

export type DeInviteComposeTurn = { role: "user" | "assistant"; content: string };

export type DeInviteComposeCreate = {
  name: string;
  slug: string | null;
  template_name: string | null;
  template_pid: string | null;
  rsvp_mode: "whatsapp" | "form" | null;
  whatsapp_phone: string | null;
  whatsapp_message: string | null;
};

export type DeInviteComposeImage = {
  target: string;
  prompt: string;
  url: string | null;
};

export type DeInviteComposeResult = {
  status: "ask" | "ready";
  reply: string;
  questions: string[];
  create: DeInviteComposeCreate | null;
  config_patch: Record<string, unknown>;
  /** Partial InviteDocument merge (preferred in studio edit). */
  document_patch: Record<string, unknown>;
  /** Paths the model claims it changed (UI summary). */
  changes: string[];
  images: DeInviteComposeImage[];
};

export type DeInviteComposeInput = {
  prompt: string;
  mode?: "create" | "edit";
  templates?: Array<{ pid: string; name: string; description?: string | null }>;
  current?: {
    name?: string;
    honoreeName?: string;
    title?: string;
    eventDateISO?: string;
    templateName?: string | null;
    config?: unknown;
    /** Full InviteDocument JSON — AI patches this in edit mode. */
    document?: unknown;
    /** Compact component / layout / effect catalog for the model. */
    catalog?: unknown;
  };
  thread?: DeInviteComposeTurn[];
};
