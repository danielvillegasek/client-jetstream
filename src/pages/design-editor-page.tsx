import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2, ChevronLeft, CircleAlert, CloudUpload, ExternalLink, Layers,
  LayoutDashboard, Minus, Monitor, PanelLeft, PanelRight, Pencil, Play, Plus,
  Redo2, RefreshCw, Save, Shapes, Share, SlidersHorizontal, Smartphone,
  Sparkles, Tablet, Undo2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { BlockInspectorPanel } from "@/components/editor/block-inspector-panel";
import { ComponentsDndPanel } from "@/components/editor/components-dnd-panel";
import { EffectsPanel } from "@/components/editor/effects-panel";
import { LayersDndPanel, type StudioScene } from "@/components/editor/layers-dnd-panel";
import { MediaLibraryPanel } from "@/components/editor/media-library-panel";
import {
  TextFormatToolbar,
} from "@/components/editor/text-format-toolbar";
import {
  CodePanel,
  QuickAddComponentPopover,
  ShareMetaPreview,
  ShareModal,
} from "@/components/editor/project-tools-panels";
import { ScreenSettingsPanel } from "@/components/editor/screen-settings-panel";
import { VariablesPanel } from "@/components/editor/variables-panel";
import { useDeIframeSrc } from "@/hooks/use-de-iframe-src";
import { isTypingTarget, useInviteDocHistory } from "@/hooks/use-invite-doc-history";
import { ApiError, api, type SharedResourceItem } from "@/lib/api";
import { sharedImageUrl, toSharedDrag } from "@/components/editor/shared-resource-grid";
import { applyNairiToInviteDocument } from "@/lib/de/apply-nairi-to-document";
import { buildRsvpConfig, rsvpBootstrapScript } from "@/lib/de/apply-rsvp-settings";
import { inviteHeadExtra } from "@/lib/de/apply-share-head";
import { createBlankInviteDocument } from "@/lib/de/blank-invite-document";
import { compileInviteDocument } from "@/lib/de/compile-invite-document";
import {
  INVITE_COMPONENT_CATALOG,
  blockFromComponent,
  type InviteComponentDef,
} from "@/lib/de/invite-block-catalog";
import {
  cloneBlockTree,
  extractBlock,
  findBlockLocation,
  flattenBlocks,
  insertBlockAt,
  moveBlockInTree,
  patchBlockById,
  removeBlockById,
  reorderBlockInTree,
  type BlockDropTarget,
} from "@/lib/de/invite-block-tree";
import { DE_COMPONENT_DND, readSharedDrag, type SharedResourceDrag } from "@/lib/de/invite-dnd";
import {
  parseInviteDocument,
  patchInviteDocMeta,
  type InviteBlock,
  type InviteBlockType,
  type InviteDocument,
  type InviteScreenSettings,
} from "@/lib/de/invite-document";
import {
  applyInviteVariables,
  detectInviteVariables,
  metaDefaultsFromConfig,
  type InviteVariable,
} from "@/lib/de/invite-variables";
import {
  EDIT_KIND_LABEL,
  applyAudioToHtml,
  ensureAudioConfig,
  extractNairiConfig,
  getByPath,
  inviteOverlayBootstrap,
  replaceNairiConfig,
  setByPath,
  type DeEditKind,
  type NairiConfig,
} from "@/lib/de/nairi-config";
import { DE_IFRAME_SANDBOX, deDocumentSrcDoc } from "@/lib/de/public-document";
import type { DeFormField } from "@/lib/de/types";
import { defaultVisualEffects, type DeVisualEffects } from "@/lib/invite-effects";
import { cn } from "@/lib/utils";

type ToolId =
  | "layers"
  | "components"
  | "uploads"
  | "variables"
  | "effects"
  | "screen"
  | "code";

type Device = "phone" | "tablet" | "desktop";
type ViewMode = "edit" | "preview";

const DEVICE_SIZE: Record<Device, { w: number; h: number }> = {
  phone: { w: 390, h: 844 },
  tablet: { w: 768, h: 1024 },
  desktop: { w: 1024, h: 740 },
};

function isImageReplaceTarget(
  block: InviteBlock | null | undefined,
  kind: DeEditKind | null,
): boolean {
  if (kind === "hero") return true;
  if (!block) return false;
  return (
    block.type === "image" ||
    block.type === "mascot" ||
    block.type === "envelopeArt" ||
    block.type === "portalOpen" ||
    block.type === "stoneArch" ||
    block.type === "heroMotif"
  );
}

function imageBindPath(
  block: InviteBlock | null | undefined,
  path: string | null,
): string {
  const raw = block?.bind || path;
  if (raw?.startsWith("images.") && raw !== "images.gallery") return raw;
  if (block?.type === "mascot") return "images.mascot";
  return "images.hero";
}

function resolveSelectedImageUrl(
  block: InviteBlock | null | undefined,
  path: string | null,
  nairi: NairiConfig | null,
): string {
  if (!block && !path) return "";
  const fromProps = String(block?.props?.src ?? "").trim();
  if (fromProps) return fromProps;
  if (!nairi) return "";
  return String(getByPath(nairi, imageBindPath(block, path)) ?? "");
}

function resolveBlockText(block: InviteBlock, nairi: NairiConfig | null): string {
  if (block.bind && nairi) {
    const v = getByPath(nairi, block.bind);
    if (v != null && String(v).trim() !== "") return String(v);
  }
  const p = block.props ?? {};
  if (block.type === "button" || block.type === "seal") return String(p.label ?? "");
  if (block.type === "eventMark") return String(p.line2 ?? p.line1 ?? "");
  if (block.type === "ageMark") return String(p.age ?? "");
  if (block.type === "xvMark") return String(p.mark ?? p.main ?? "");
  if (typeof p.text === "string") return p.text;
  if (typeof p.label === "string") return p.label;
  return "";
}

function editKindForBlock(type: InviteBlockType): DeEditKind | null {
  switch (type) {
    case "heading":
    case "text":
    case "frame":
      return "text";
    case "countdown":
      return "countdown";
    case "gallery":
      return "gallery";
    case "schedule":
      return "schedule";
    case "padrinos":
      return "padrinos";
    case "map":
      return "location";
    case "dress":
      return "dress";
    case "gift":
      return "gift";
    case "player":
      return "player";
    case "button":
      return "confirm";
    case "dateBadge":
    case "calendar":
    case "date":
      return "date";
    case "xvMark":
      return "xvMark";
    case "eventMark":
      return "eventMark";
    case "ageMark":
      return "ageMark";
    case "image":
    case "seal":
    case "envelopeArt":
    case "mascot":
    case "portalOpen":
    case "stoneArch":
    case "heroMotif":
    case "waxEnvelope":
      return "hero";
    case "greca":
    case "spacer":
    case "html":
    case "container":
      return "block";
    default:
      return "block";
  }
}

type CanvasContextMenu =
  | {
      kind: "block";
      x: number;
      y: number;
      blockId: string;
      editKind: DeEditKind | null;
      path?: string;
      label?: string;
      parentId: string | null;
      index: number;
      siblingCount: number;
      isContainer: boolean;
      hidden: boolean;
    }
  | {
      kind: "canvas";
      x: number;
      y: number;
    };

type QuickAddState = {
  x: number;
  y: number;
  title: string;
  target: BlockDropTarget;
};

export function DesignEditorPage() {
  const { pid = "" } = useParams<{ pid: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tool, setTool] = useState<ToolId>("layers");
  const [panel, setPanel] = useState<"layers" | "inspector" | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [editorWidth, setEditorWidth] = useState(1200);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const compact = editorWidth < 704;
  const singlePanel = editorWidth < 980;
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [device, setDevice] = useState<Device>("phone");
  const [manualZoom, setManualZoom] = useState<number | null>(null);
  const canvasDim = DEVICE_SIZE[device];
  // Leave space for the dimension badge, selection frame and its corner handles.
  const fitZoom = Math.floor(100 * Math.min(
    (viewport.width - 32) / canvasDim.w,
    (viewport.height - 68) / canvasDim.h,
    1,
  ));
  const zoom = manualZoom ?? Math.max(10, fitZoom);
  const [scene, setScene] = useState<StudioScene>("cover");
  const [screenRole, setScreenRole] = useState<"cover" | "content">("cover");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [status, setStatus] = useState("draft");
  const [rsvpMode, setRsvpMode] = useState("whatsapp");
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [confirmLabel, setConfirmLabel] = useState("CONFIRMAR ASISTENCIA");
  const [formFields, setFormFields] = useState<DeFormField[]>([
    { key: "name", label: "Nombre", type: "text", required: true },
    { key: "quantity", label: "Cantidad de entradas", type: "number", required: true },
  ]);

  const [inviteDoc, setInviteDoc] = useState<InviteDocument | null>(null);
  const inviteDocRef = useRef<InviteDocument | null>(null);
  inviteDocRef.current = inviteDoc;

  const [baseHtml, setBaseHtml] = useState("");
  const [draftCss, setDraftCss] = useState("");
  const [nairi, setNairi] = useState<NairiConfig | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [panelKind, setPanelKind] = useState<DeEditKind | null>(null);
  const [panelPath, setPanelPath] = useState<string | null>(null);

  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const editsArmedRef = useRef(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [iframePaintDoc, setIframePaintDoc] = useState("");
  const iframeWrapRef = useRef<HTMLDivElement>(null);

  const [ctxMenu, setCtxMenu] = useState<CanvasContextMenu | null>(null);
  const [quickAdd, setQuickAdd] = useState<QuickAddState | null>(null);
  const [draggingDef, setDraggingDef] = useState<InviteComponentDef | null>(null);
  const [draggingShared, setDraggingShared] = useState<SharedResourceDrag | null>(null);
  const externalDropRef = useRef<{ targetBlockId: string | null; position: "before" | "after" | "inside" | "end" }>({
    targetBlockId: null,
    position: "end",
  });

  const docHistory = useInviteDocHistory();
  const docHistoryRef = useRef(docHistory);
  docHistoryRef.current = docHistory;

  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const sceneRef = useRef(scene);
  sceneRef.current = scene;
  const selectedIdRef = useRef(selectedBlockId);
  selectedIdRef.current = selectedBlockId;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const projectQuery = useQuery({
    queryKey: ["de-project", pid],
    queryFn: () => api.getProject(pid),
    enabled: Boolean(pid),
  });

  const project = projectQuery.data;

  const bootPidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!project || !pid || bootPidRef.current === pid) return;
    bootPidRef.current = pid;

    setName(project.name || "");
    setSlug(project.slug || "");
    setStatus(project.status || "draft");
    setRsvpMode(project.rsvp_mode || "whatsapp");
    setWhatsappPhone(project.whatsapp_phone || "");
    setWhatsappMessage(
      project.whatsapp_message || "¡Hola{{name}}! Confirmo mi asistencia a {{event}}.{{link}}",
    );
    setFormFields(
      project.form_fields?.length
        ? project.form_fields
        : [
            { key: "name", label: "Nombre", type: "text", required: true },
            { key: "quantity", label: "Cantidad de entradas", type: "number", required: true },
          ],
    );

    let studio = parseInviteDocument(project.document);
    let html = project.html || "";
    let css = project.css || "";

    // Seed InviteDocument when missing — unless preview HTML already has Portada/Contenido shells
    // (legacy templates): keep that HTML and switch scenes via postMessage.
    if (!studio) {
      if (!html.trim() || !html.includes('data-de-block="scenes"')) {
        studio = createBlankInviteDocument(project.name);
        const compiled = compileInviteDocument(studio);
        html = compiled.html;
        css = compiled.css;
      }
    } else if (!studio.dirtyHtml) {
      const compiled = compileInviteDocument(studio);
      html = compiled.html;
      css = compiled.css;
    }

    setInviteDoc(studio);
    setBaseHtml(html);
    setDraftCss(css);
    const cfg = extractNairiConfig(html);
    setNairi(cfg ? ensureAudioConfig(cfg, html) : null);
    if (cfg?.whatsapp?.phone && !(project.whatsapp_phone || "").trim()) {
      setWhatsappPhone(cfg.whatsapp.phone);
    }
    if (cfg?.ui?.confirm) setConfirmLabel(cfg.ui.confirm);

    const first = studio?.screens.find((s) => s.role === "cover")?.blocks.find((b) => b.visible !== false);
    setSelectedBlockId(first?.id ?? null);
    setPanelKind(first ? editKindForBlock(first.type) : null);
    setPanelPath(first?.bind ?? null);
    setIframePaintDoc("");
    editsArmedRef.current = false;
    dirtyRef.current = false;
    setDirty(false);
    setSaveMsg(null);
    setSaveError(null);
    docHistoryRef.current.clear();
    setReloadNonce((n) => n + 1);
  }, [project, pid]);

  useEffect(() => {
    if (bootPidRef.current !== pid) return;
    editsArmedRef.current = false;
    const t = window.setTimeout(() => {
      docHistoryRef.current.clear();
      dirtyRef.current = false;
      setDirty(false);
      editsArmedRef.current = true;
    }, 0);
    return () => {
      window.clearTimeout(t);
      editsArmedRef.current = false;
    };
  }, [pid, project?.pid]);

  useEffect(() => {
    if (!pid) return;
    bootPidRef.current = null;
  }, [pid]);

  const markDirty = useCallback(() => {
    if (!editsArmedRef.current) return;
    dirtyRef.current = true;
    setDirty(true);
    setSaveMsg(null);
    setSaveError(null);
  }, []);

  const previewSlug = slug || project?.slug || "evento";
  const publicPath = project?.public_path || `/e/${encodeURIComponent(previewSlug)}`;
  const publicUrl =
    typeof window !== "undefined" ? `${window.location.origin}${publicPath}` : publicPath;

  const previewHtml = useMemo(() => {
    if (!baseHtml) return "";
    if (!nairi) return baseHtml;
    const nextCfg: NairiConfig = {
      ...nairi,
      whatsapp: {
        phone: whatsappPhone || nairi.whatsapp.phone,
        message: whatsappMessage || nairi.whatsapp.message,
      },
      ui: {
        ...nairi.ui,
        confirm: confirmLabel || nairi.ui.confirm || "CONFIRMAR ASISTENCIA",
      },
    };
    return applyAudioToHtml(replaceNairiConfig(baseHtml, nextCfg), nextCfg);
  }, [baseHtml, nairi, whatsappPhone, whatsappMessage, confirmLabel]);

  const detectedVars = useMemo(
    () => detectInviteVariables(previewHtml || baseHtml, draftCss, { pageUrl: publicUrl }),
    [previewHtml, baseHtml, draftCss, publicUrl],
  );

  const shareMeta = useMemo(() => {
    const slots = inviteDoc?.meta.slots ?? {};
    const byKey = (key: string) =>
      slots[key]?.trim() ||
      detectedVars.find((v) => v.source === "meta" && v.key === key)?.value?.trim() ||
      "";
    const defaults = metaDefaultsFromConfig(nairi, publicUrl);
    return {
      title:
        byKey("og:title") ||
        byKey("title") ||
        inviteDoc?.meta.title ||
        defaults.title ||
        name ||
        "Invitación",
      description:
        byKey("og:description") ||
        byKey("description") ||
        inviteDoc?.meta.description ||
        defaults.description ||
        "",
      imageUrl:
        byKey("og:image") ||
        byKey("twitter:image") ||
        inviteDoc?.meta.ogImage ||
        defaults.imageUrl ||
        "",
      iconUrl: byKey("icon") || byKey("apple-touch-icon") || "",
      siteName: byKey("og:site_name") || defaults.siteName || "",
      themeColor:
        byKey("theme-color") || inviteDoc?.meta.themeColor || defaults.themeColor || "#1A3328",
      pageUrl: byKey("og:url") || publicUrl,
    };
  }, [detectedVars, nairi, name, inviteDoc?.meta, publicUrl]);

  const previewSrcDoc = useMemo(() => {
    if (!project || !previewHtml.trim()) return "";
    const cfg = buildRsvpConfig({
      name: name || project.name,
      slug: previewSlug,
      rsvp_mode: rsvpMode,
      whatsapp_phone: whatsappPhone,
      whatsapp_message: whatsappMessage,
    });
    cfg.confirmLabel = confirmLabel || "CONFIRMAR ASISTENCIA";
    cfg.editorPreview = viewMode === "edit";
    const overlayCfg = nairi
      ? {
          ...nairi,
          whatsapp: {
            phone: whatsappPhone || nairi.whatsapp.phone,
            message: whatsappMessage || nairi.whatsapp.message,
          },
          ui: {
            ...nairi.ui,
            confirm: confirmLabel || nairi.ui.confirm || "CONFIRMAR ASISTENCIA",
          },
        }
      : null;
    const editorScene = scene === "invite" ? "invite" : "cover";
    return deDocumentSrcDoc({
      title: name || project.name,
      html: previewHtml,
      css: draftCss,
      headExtra: inviteHeadExtra(previewHtml, metaDefaultsFromConfig(overlayCfg, publicUrl)),
      bootstrap: `${inviteOverlayBootstrap(overlayCfg)}${rsvpBootstrapScript(cfg)}<script>window.__DE_EDITOR_SCENE__=${JSON.stringify(editorScene)};</script>`,
    });
  }, [
    project,
    name,
    previewSlug,
    rsvpMode,
    whatsappPhone,
    whatsappMessage,
    confirmLabel,
    viewMode,
    nairi,
    previewHtml,
    draftCss,
    publicUrl,
    scene,
  ]);

  // Freeze iframe document except on explicit reloadNonce or edit/preview switch.
  useEffect(() => {
    if (!previewSrcDoc) {
      setIframePaintDoc("");
      return;
    }
    setIframePaintDoc(`${previewSrcDoc}\n<!--de-n:${reloadNonce}-->`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- remount only on nonce
  }, [reloadNonce]);

  useEffect(() => {
    if (iframePaintDoc || !previewSrcDoc) return;
    setIframePaintDoc(`${previewSrcDoc}\n<!--de-n:${reloadNonce}-->`);
  }, [previewSrcDoc, iframePaintDoc, reloadNonce]);

  const viewBootRef = useRef(true);
  useEffect(() => {
    if (viewBootRef.current) {
      viewBootRef.current = false;
      return;
    }
    setReloadNonce((n) => n + 1);
  }, [viewMode]);

  const iframeSrc = useDeIframeSrc(iframePaintDoc);

  const postPreview = useCallback((msg: Record<string, unknown>): boolean => {
    const iframe = iframeWrapRef.current?.querySelector("iframe");
    const win = iframe?.contentWindow;
    if (!win || !iframePaintDoc) return false;
    win.postMessage(msg, "*");
    return true;
  }, [iframePaintDoc]);

  // Sync scene & selection whenever iframe loads or scene/selectedBlockId changes.
  // Retries: blob iframe can miss the first postMessage before RUNTIME binds.
  useEffect(() => {
    if (!iframeSrc || scene === "share") return;
    let cancelled = false;
    const timers: number[] = [];
    const sync = () => {
      if (cancelled) return;
      const iframe = iframeWrapRef.current?.querySelector("iframe");
      const win = iframe?.contentWindow;
      if (!win) return;
      const sc = scene === "invite" ? "invite" : "cover";
      win.postMessage({ type: "de-force-scene", scene: sc }, "*");
      win.postMessage(
        { type: "de-select-block", blockId: viewMode === "edit" ? selectedBlockId : null },
        "*",
      );
    };
    sync();
    for (const ms of [32, 120, 350, 800]) {
      timers.push(window.setTimeout(sync, ms));
    }
    const iframe = iframeWrapRef.current?.querySelector("iframe");
    iframe?.addEventListener("load", sync);
    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
      iframe?.removeEventListener("load", sync);
    };
  }, [iframeSrc, scene, selectedBlockId, viewMode]);

  const goScene = useCallback(
    (sc: StudioScene) => {
      setScene(sc);
      if (sc === "share") {
        setSelectedBlockId(null);
        setPanelKind(null);
        setPanelPath(null);
        setTool("variables");
        return;
      }
      if (sceneRef.current === "share") setTool("layers");
      setScreenRole(sc === "cover" ? "cover" : "content");
      setSelectedBlockId(null);
      setPanelKind(null);
      setPanelPath(null);
      const iframe = iframeWrapRef.current?.querySelector("iframe");
      iframe?.contentWindow?.postMessage(
        { type: "de-force-scene", scene: sc === "invite" ? "invite" : "cover" },
        "*",
      );
    },
    [],
  );

  const liveRef = useRef({
    nairi,
    inviteDoc,
    baseHtml,
    previewHtml,
    draftCss,
    rsvpMode,
    confirmLabel,
    whatsappPhone,
    whatsappMessage,
  });
  liveRef.current = {
    nairi,
    inviteDoc,
    baseHtml,
    previewHtml,
    draftCss,
    rsvpMode,
    confirmLabel,
    whatsappPhone,
    whatsappMessage,
  };

  function isOrderOnlyChange(
    prev: InviteDocument | null,
    next: InviteDocument,
    role: "cover" | "content",
  ): boolean {
    const a = prev?.screens.find((s) => s.role === role);
    const b = next.screens.find((s) => s.role === role);
    if (!a || !b || a.blocks.length !== b.blocks.length || a.blocks.length === 0) return false;
    const prevIds = a.blocks.map((x) => x.id);
    const nextIds = b.blocks.map((x) => x.id);
    if (prevIds.join("\0") === nextIds.join("\0")) return false;
    const set = new Set(prevIds);
    return nextIds.every((id) => set.has(id));
  }

  const applyInviteDoc = useCallback(
    (next: InviteDocument, opts?: { skipHistory?: boolean; selectId?: string | null }) => {
      const compiled = compileInviteDocument(next);
      const prev = inviteDocRef.current;
      if (
        !opts?.skipHistory &&
        prev &&
        editsArmedRef.current &&
        JSON.stringify(prev) !== JSON.stringify(next)
      ) {
        docHistoryRef.current.record(prev);
      }
      setInviteDoc(next);
      setBaseHtml(compiled.html);
      setDraftCss(compiled.css);
      const cfg = extractNairiConfig(compiled.html);
      const nairiCfg = cfg ? ensureAudioConfig(cfg, compiled.html) : null;
      if (nairiCfg) setNairi(nairiCfg);

      const activeBlockId = opts?.selectId !== undefined ? opts.selectId : selectedIdRef.current;
      const sc = sceneRef.current === "invite" ? "invite" : "cover";
      let ok = false;

      if (sc === "invite" && isOrderOnlyChange(prev, next, "content")) {
        const content = next.screens.find((s) => s.role === "content");
        ok = postPreview({
          type: "de-reorder-blocks",
          scene: "invite",
          blockIds: content?.blocks.map((b) => b.id) ?? [],
          blockId: activeBlockId,
        });
      }

      if (!ok) {
        ok = postPreview({
          type: "de-live-document",
          html: compiled.html,
          css: compiled.css,
          config: nairiCfg ?? undefined,
          scene: sc,
          blockId: activeBlockId,
        });
      }
      if (!ok) setReloadNonce((n) => n + 1);
    },
    [postPreview],
  );

  const selectBlock = useCallback((blockId: string | null, docOverride?: InviteDocument | null) => {
    setSelectedBlockId(blockId);
    const activeDoc = docOverride ?? inviteDocRef.current;
    if (!blockId || !activeDoc) {
      setPanelKind(null);
      setPanelPath(null);
      return;
    }
    const block = activeDoc.screens
      .flatMap((s) => flattenBlocks(s.blocks))
      .find((b) => b.id === blockId);
    if (!block) return;
    setPanelKind(editKindForBlock(block.type));
    setPanelPath(block.bind ?? null);
    setTool("layers");
    setPanel("inspector");
  }, []);

  const reorderBlock = useCallback(
    (screenId: string, blockId: string, dir: -1 | 1, selectId?: string | null) => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      const screens = doc.screens.map((s) =>
        s.id === screenId ? { ...s, blocks: reorderBlockInTree(s.blocks, blockId, dir) } : s,
      );
      const nextDoc = { ...doc, screens };
      applyInviteDoc(nextDoc, { selectId: selectId !== undefined ? selectId : selectedIdRef.current });
      if (selectId) selectBlock(selectId, nextDoc);
      markDirty();
    },
    [applyInviteDoc, markDirty, selectBlock],
  );

  const moveBlock = useCallback(
    (screenId: string, blockId: string, target: BlockDropTarget, selectId?: string | null) => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      const screens = doc.screens.map((s) =>
        s.id === screenId ? { ...s, blocks: moveBlockInTree(s.blocks, blockId, target) } : s,
      );
      const nextDoc = { ...doc, screens };
      applyInviteDoc(nextDoc, { selectId: selectId !== undefined ? selectId : selectedIdRef.current });
      if (selectId) selectBlock(selectId, nextDoc);
      markDirty();
    },
    [applyInviteDoc, markDirty, selectBlock],
  );

  const moveBlockToScreen = useCallback(
    (blockId: string, targetRole: "cover" | "content") => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      let extracted: InviteBlock | null = null;
      const stripped = doc.screens.map((s) => {
        const res = extractBlock(s.blocks, blockId);
        if (res.extracted) extracted = res.extracted;
        return { ...s, blocks: res.blocks };
      });
      if (!extracted) return;
      const blockToInsert: InviteBlock = extracted;
      const nextScreens = stripped.map((s) =>
        s.role === targetRole
          ? {
              ...s,
              blocks: insertBlockAt(s.blocks, { parentId: null, index: s.blocks.length }, blockToInsert),
            }
          : s,
      );
      const nextDoc = { ...doc, screens: nextScreens };
      applyInviteDoc(nextDoc, { selectId: blockId });
      goScene(targetRole === "cover" ? "cover" : "invite");
      selectBlock(blockId, nextDoc);
      markDirty();
    },
    [applyInviteDoc, goScene, markDirty, selectBlock],
  );

  const removeBlock = useCallback(
    (blockId: string) => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      const screens = doc.screens.map((s) => ({
        ...s,
        blocks: removeBlockById(s.blocks, blockId),
      }));
      applyInviteDoc({ ...doc, screens }, { selectId: null });
      markDirty();
      if (selectedIdRef.current === blockId) {
        setSelectedBlockId(null);
        setPanelKind(null);
        setPanelPath(null);
      }
      setCtxMenu(null);
    },
    [applyInviteDoc, markDirty],
  );

  const duplicateBlock = useCallback(
    (blockId: string) => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      let newId: string | null = null;
      const screens = doc.screens.map((s) => {
        const loc = findBlockLocation(s.blocks, blockId);
        if (!loc) return s;
        const copy = cloneBlockTree(loc.block);
        newId = copy.id;
        return {
          ...s,
          blocks: insertBlockAt(s.blocks, { parentId: loc.parentId, index: loc.index + 1 }, copy),
        };
      });
      if (!newId) return;
      const nextDoc = { ...doc, screens };
      applyInviteDoc(nextDoc, { selectId: newId });
      markDirty();
      selectBlock(newId, nextDoc);
    },
    [applyInviteDoc, markDirty, selectBlock],
  );

  const toggleBlockVisible = useCallback(
    (blockId: string) => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      const cur = doc.screens.flatMap((s) => flattenBlocks(s.blocks)).find((b) => b.id === blockId);
      if (!cur) return;
      const screens = doc.screens.map((s) => ({
        ...s,
        blocks: patchBlockById(s.blocks, blockId, { visible: cur.visible === false ? true : false }),
      }));
      applyInviteDoc({ ...doc, screens }, { selectId: blockId });
      markDirty();
    },
    [applyInviteDoc, markDirty],
  );

  const addComponent = useCallback(
    (def: InviteComponentDef, target?: BlockDropTarget) => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      const role: "cover" | "content" = sceneRef.current === "cover" ? "cover" : "content";
      if (sceneRef.current === "share") goScene("invite");
      const screen = doc.screens.find((s) => s.role === role);
      if (!screen) return;
      const id = `${def.type}-${crypto.randomUUID().slice(0, 8)}`;
      const block = blockFromComponent(def, id);
      const drop: BlockDropTarget = target ?? {
        parentId: null,
        index: screen.blocks.length,
      };
      const safeDrop: BlockDropTarget =
        def.type === "container"
          ? { parentId: null, index: drop.parentId ? screen.blocks.length : drop.index }
          : drop;
      const screens = doc.screens.map((s) =>
        s.id === screen.id ? { ...s, blocks: insertBlockAt(s.blocks, safeDrop, block) } : s,
      );
      const nextDoc = { ...doc, screens };
      applyInviteDoc(nextDoc, { selectId: id });
      markDirty();
      selectBlock(id, nextDoc);
    },
    [applyInviteDoc, goScene, markDirty, selectBlock],
  );

  const addSharedImage = useCallback(
    (item: SharedResourceItem | SharedResourceDrag, target?: BlockDropTarget) => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      const role: "cover" | "content" = sceneRef.current === "cover" ? "cover" : "content";
      if (sceneRef.current === "share") goScene("invite");
      const screen = doc.screens.find((s) => s.role === role);
      if (!screen) return;
      const id = `image-${crypto.randomUUID().slice(0, 8)}`;
      const src = "thumb_url" in item ? sharedImageUrl(item) : item.url;
      const block = {
        id,
        type: "image" as const,
        props: { src, variant: "sticker", fixedSrc: true, alt: item.title },
      };
      const drop: BlockDropTarget = target ?? {
        parentId: null,
        index: screen.blocks.length,
      };
      const screens = doc.screens.map((s) =>
        s.id === screen.id ? { ...s, blocks: insertBlockAt(s.blocks, drop, block) } : s,
      );
      const nextDoc = { ...doc, screens };
      applyInviteDoc(nextDoc, { selectId: id });
      markDirty();
      selectBlock(id, nextDoc);
    },
    [applyInviteDoc, goScene, markDirty, selectBlock],
  );

  const patchSelectedBlock = useCallback(
    (patch: Partial<InviteBlock>) => {
      const doc = inviteDocRef.current;
      const id = selectedIdRef.current;
      if (!doc || !id) return;
      const screens = doc.screens.map((s) => ({
        ...s,
        blocks: patchBlockById(s.blocks, id, patch),
      }));
      applyInviteDoc({ ...doc, screens }, { selectId: id });
      markDirty();
    },
    [applyInviteDoc, markDirty],
  );

  const patchScreenSettings = useCallback(
    (role: "cover" | "content", settings: InviteScreenSettings) => {
      const doc = inviteDocRef.current;
      if (!doc || doc.dirtyHtml) return;
      const prev = doc.screens.find((s) => s.role === role)?.settings;
      if (JSON.stringify(prev ?? null) === JSON.stringify(settings)) return;
      const screens = doc.screens.map((s) => (s.role === role ? { ...s, settings } : s));
      let nextDoc: InviteDocument = { ...doc, screens };
      if (role === "cover" && settings.transition) {
        const t = settings.transition;
        nextDoc = {
          ...nextDoc,
          transition: {
            type: t.type === "none" ? "fade" : t.type,
            durationMs: t.durationMs,
            confettiOnOpen: Boolean(t.confettiOnOpen),
          },
        };
      }
      applyInviteDoc(nextDoc);
      markDirty();
    },
    [applyInviteDoc, markDirty],
  );

  const undoInviteDoc = useCallback(() => {
    const prev = docHistoryRef.current.undo(inviteDocRef.current);
    if (!prev) return;
    applyInviteDoc(prev, { skipHistory: true });
    markDirty();
  }, [applyInviteDoc, markDirty]);

  const redoInviteDoc = useCallback(() => {
    const next = docHistoryRef.current.redo(inviteDocRef.current);
    if (!next) return;
    applyInviteDoc(next, { skipHistory: true });
    markDirty();
  }, [applyInviteDoc, markDirty]);

  const varsLiveTimerRef = useRef<number | null>(null);
  const applyVariablesLive = useCallback(
    (edits: InviteVariable[]) => {
      if (varsLiveTimerRef.current != null) window.clearTimeout(varsLiveTimerRef.current);
      varsLiveTimerRef.current = window.setTimeout(() => {
        varsLiveTimerRef.current = null;
        const s = liveRef.current;
        const result = applyInviteVariables(s.previewHtml || s.baseHtml, s.draftCss, edits, {});
        setBaseHtml(result.html);
        setDraftCss(result.css);
        const metaEdits = edits
          .filter((e) => e.source === "meta")
          .map((e) => ({ key: e.key, value: e.value }));
        if (result.config) {
          setNairi(result.config);
          if (result.config.whatsapp?.phone) setWhatsappPhone(result.config.whatsapp.phone);
          if (result.config.whatsapp?.message) setWhatsappMessage(result.config.whatsapp.message);
          if (result.config.ui?.confirm) setConfirmLabel(result.config.ui.confirm);
        }
        if (s.inviteDoc && !s.inviteDoc.dirtyHtml && (result.config || metaEdits.length > 0)) {
          if (editsArmedRef.current) docHistoryRef.current.record(s.inviteDoc);
          let nextDoc = s.inviteDoc;
          if (result.config) {
            nextDoc = applyNairiToInviteDocument(nextDoc, result.config, {
              mode: s.rsvpMode,
              confirmLabel: result.config.ui?.confirm || s.confirmLabel,
              whatsappPhone: result.config.whatsapp?.phone || s.whatsappPhone,
              whatsappMessage: result.config.whatsapp?.message || s.whatsappMessage,
            });
          }
          if (metaEdits.length > 0) nextDoc = patchInviteDocMeta(nextDoc, metaEdits);
          setInviteDoc(nextDoc);
        }
        const ok = postPreview({
          type: "de-live-patch",
          config: result.config,
          effects: result.config?.effects,
        });
        if (!ok) setReloadNonce((n) => n + 1);
        markDirty();
      }, 180);
    },
    [postPreview, markDirty],
  );

  const applyEffectsLive = useCallback(
    (next: DeVisualEffects) => {
      const s = liveRef.current;
      if (!s.inviteDoc && !s.nairi) return;
      if (s.inviteDoc && !s.inviteDoc.dirtyHtml) {
        if (JSON.stringify(s.inviteDoc.effects ?? null) === JSON.stringify(next)) return;
        if (editsArmedRef.current) docHistoryRef.current.record(s.inviteDoc);
        const nextDoc = { ...s.inviteDoc, effects: next };
        const compiled = compileInviteDocument(nextDoc);
        setInviteDoc(nextDoc);
        setBaseHtml(compiled.html);
        setDraftCss(compiled.css);
        const extracted = extractNairiConfig(compiled.html);
        const cfg = extracted ? ensureAudioConfig(extracted, compiled.html) : s.nairi;
        if (cfg) setNairi(cfg);
        const ok = postPreview({ type: "de-live-patch", config: cfg, effects: next });
        if (!ok) setReloadNonce((n) => n + 1);
        markDirty();
      } else if (s.nairi) {
        const cfg = { ...s.nairi, effects: next };
        setNairi(cfg);
        setBaseHtml(replaceNairiConfig(s.baseHtml || s.previewHtml, cfg));
        const ok = postPreview({ type: "de-live-patch", config: cfg, effects: next });
        if (!ok) setReloadNonce((n) => n + 1);
        markDirty();
      }
    },
    [postPreview, markDirty],
  );

  const handleNairiChange = useCallback(
    (next: NairiConfig) => {
      const prev = liveRef.current.nairi;
      const doc = liveRef.current.inviteDoc;
      const s = liveRef.current;
      const mediaChanged = JSON.stringify(next.images ?? {}) !== JSON.stringify(prev?.images ?? {});
      const stylesChanged = JSON.stringify(next.styles ?? {}) !== JSON.stringify(prev?.styles ?? {});
      setNairi(next);
      setBaseHtml((h) => (h ? replaceNairiConfig(h, next) : h));

      let nextDoc = doc;
      if (doc && !doc.dirtyHtml) {
        if (editsArmedRef.current && (mediaChanged || stylesChanged)) {
          docHistoryRef.current.record(doc);
        }
        nextDoc = applyNairiToInviteDocument(doc, next, {
          mode: s.rsvpMode,
          confirmLabel: next.ui?.confirm || s.confirmLabel,
          whatsappPhone: next.whatsapp?.phone || s.whatsappPhone,
          whatsappMessage: next.whatsapp?.message || s.whatsappMessage,
        });
        setInviteDoc(nextDoc);
      }
      postPreview({ type: "de-live-patch", config: next, effects: next.effects });
      if ((mediaChanged || stylesChanged) && nextDoc && !nextDoc.dirtyHtml) {
        const compiled = compileInviteDocument(nextDoc);
        setBaseHtml(compiled.html);
        setDraftCss(compiled.css);
        const extracted = extractNairiConfig(compiled.html);
        const liveCfg = extracted ? ensureAudioConfig(extracted, compiled.html) : next;
        if (extracted) setNairi(liveCfg);
        if (mediaChanged) {
          postPreview({
            type: "de-live-document",
            html: compiled.html,
            css: compiled.css,
            config: liveCfg,
            scene: sceneRef.current === "invite" ? "invite" : "cover",
            blockId: selectedIdRef.current,
          });
        }
      }
      markDirty();
    },
    [postPreview, markDirty],
  );

  const applyBlockText = useCallback(
    (block: InviteBlock, value: string) => {
      if (block.bind && nairi) {
        handleNairiChange(setByPath(nairi, block.bind, value));
        return;
      }
      if (block.type === "button" || block.type === "seal") {
        patchSelectedBlock({ props: { ...(block.props ?? {}), label: value } });
        if (block.type === "button") {
          setConfirmLabel(value);
          markDirty();
        }
        return;
      }
      if (block.type === "eventMark") {
        patchSelectedBlock({ props: { ...(block.props ?? {}), line2: value } });
        return;
      }
      if (block.type === "ageMark") {
        patchSelectedBlock({ props: { ...(block.props ?? {}), age: value } });
        return;
      }
      if (block.type === "xvMark") {
        patchSelectedBlock({ props: { ...(block.props ?? {}), mark: value, main: value } });
        return;
      }
      patchSelectedBlock({ props: { ...(block.props ?? {}), text: value, label: value } });
    },
    [nairi, handleNairiChange, patchSelectedBlock, markDirty],
  );

  // Listen for iframe editor events (clicks, context menu, drag-reorder, resize, rotate, quick actions, external drag targets).
  useEffect(() => {
    function iframePointToViewport(clientX?: number, clientY?: number, rect?: { left: number; top: number; width: number; bottom: number }) {
      const iframe = iframeWrapRef.current?.querySelector("iframe");
      const ir = iframe?.getBoundingClientRect();
      const scale = zoomRef.current / 100;
      if (ir && clientX != null && clientY != null) {
        return {
          x: Math.min(Math.max(8, ir.left + clientX * scale), window.innerWidth - 220),
          y: Math.min(Math.max(8, ir.top + clientY * scale), window.innerHeight - 320),
        };
      }
      if (ir && rect) {
        return {
          x: Math.min(Math.max(8, ir.left + (rect.left + rect.width / 2) * scale), window.innerWidth - 220),
          y: Math.min(Math.max(8, ir.top + rect.bottom * scale + 8), window.innerHeight - 320),
        };
      }
      return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    }

    function onMessage(ev: MessageEvent) {
      const data = ev.data as Record<string, unknown> | null;
      if (!data || typeof data.type !== "string") return;

      if (data.type === "de-scene-changed") {
        if (viewModeRef.current !== "preview") return;
        const sc = data.scene === "invite" ? "invite" : "cover";
        if (sceneRef.current !== sc) selectBlock(null);
        setScene(sc);
        setScreenRole(sc === "invite" ? "content" : "cover");
        return;
      }

      if (data.type === "de-external-drag-target") {
        externalDropRef.current = {
          targetBlockId: typeof data.targetBlockId === "string" ? data.targetBlockId : null,
          position: (data.position as "before" | "after" | "inside" | "end") || "end",
        };
        return;
      }

      if (data.type === "de-block-pick") {
        if (viewModeRef.current !== "edit") return;
        selectBlock(typeof data.blockId === "string" ? data.blockId : null);
        return;
      }

      if (data.type === "de-block-add-after") {
        if (viewModeRef.current !== "edit") return;
        const doc = inviteDocRef.current;
        const blockId = typeof data.blockId === "string" ? data.blockId : null;
        if (!doc || !blockId) return;
        const rect = data.rect as { left: number; top: number; width: number; bottom: number } | undefined;
        const pos = iframePointToViewport(undefined, undefined, rect);
        for (const screen of doc.screens) {
          const loc = findBlockLocation(screen.blocks, blockId);
          if (!loc) continue;
          setQuickAdd({
            x: pos.x,
            y: pos.y,
            title: "Agregar bloque debajo",
            target: { parentId: loc.parentId, index: loc.index + 1 },
          });
          return;
        }
        return;
      }

      if (data.type === "de-canvas-context") {
        if (viewModeRef.current !== "edit") return;
        const pos = iframePointToViewport(Number(data.clientX), Number(data.clientY));
        setCtxMenu({ kind: "canvas", x: pos.x, y: pos.y });
        return;
      }

      if (data.type === "de-block-context") {
        if (viewModeRef.current !== "edit") return;
        const blockId = typeof data.blockId === "string" ? data.blockId : null;
        const doc = inviteDocRef.current;
        if (!blockId || !doc) return;
        selectBlock(blockId, doc);
        const pos = iframePointToViewport(
          data.clientX != null ? Number(data.clientX) : undefined,
          data.clientY != null ? Number(data.clientY) : undefined,
          data.rect as { left: number; top: number; width: number; bottom: number } | undefined,
        );
        for (const screen of doc.screens) {
          const loc = findBlockLocation(screen.blocks, blockId);
          if (!loc) continue;
          setCtxMenu({
            kind: "block",
            x: pos.x,
            y: pos.y,
            blockId,
            editKind: editKindForBlock(loc.block.type),
            path: loc.block.bind ?? undefined,
            label: loc.block.type,
            parentId: loc.parentId,
            index: loc.index,
            siblingCount: loc.siblings.length,
            isContainer: loc.block.type === "container",
            hidden: loc.block.visible === false,
          });
          return;
        }
        return;
      }

      if (data.type === "de-block-move-dir") {
        if (viewModeRef.current !== "edit") return;
        const doc = inviteDocRef.current;
        const blockId = typeof data.blockId === "string" ? data.blockId : null;
        if (!doc || doc.dirtyHtml || !blockId) return;
        const dir: -1 | 1 = data.dir === -1 ? -1 : 1;
        for (const screen of doc.screens) {
          if (findBlockLocation(screen.blocks, blockId)) {
            reorderBlock(screen.id, blockId, dir, blockId);
            return;
          }
        }
        return;
      }

      if (data.type === "de-block-style-patch") {
        if (viewModeRef.current !== "edit") return;
        const doc = inviteDocRef.current;
        const blockId = typeof data.blockId === "string" ? data.blockId : null;
        const stylePatch = data.style as Record<string, string> | undefined;
        if (!doc || doc.dirtyHtml || !blockId || !stylePatch) return;
        if (editsArmedRef.current) docHistoryRef.current.record(doc);
        const patchSt = (blocks: InviteBlock[]): InviteBlock[] =>
          blocks.map((b) => {
            if (b.id === blockId) {
              const nextSt = { ...b.style, ...stylePatch };
              for (const k of Object.keys(stylePatch)) {
                if (stylePatch[k] === "") delete (nextSt as Record<string, unknown>)[k];
              }
              return { ...b, style: Object.keys(nextSt).length ? nextSt : undefined };
            }
            return b.children ? { ...b, children: patchSt(b.children) } : b;
          });
        applyInviteDoc(
          { ...doc, screens: doc.screens.map((s) => ({ ...s, blocks: patchSt(s.blocks) })) },
          { selectId: blockId },
        );
        markDirty();
        return;
      }

      if (data.type === "de-block-resize") {
        if (viewModeRef.current !== "edit") return;
        const doc = inviteDocRef.current;
        const blockId = typeof data.blockId === "string" ? data.blockId : null;
        if (!doc || doc.dirtyHtml || !blockId) return;
        if (editsArmedRef.current) docHistoryRef.current.record(doc);
        const patchSt = (blocks: InviteBlock[]): InviteBlock[] =>
          blocks.map((b) => {
            if (b.id === blockId) {
              return {
                ...b,
                style: {
                  ...b.style,
                  maxWidth: typeof data.maxWidth === "string" ? data.maxWidth : b.style?.maxWidth,
                  width: typeof data.width === "string" ? data.width : "100%",
                  margin: b.style?.margin || "0 auto",
                },
              };
            }
            return b.children ? { ...b, children: patchSt(b.children) } : b;
          });
        applyInviteDoc(
          { ...doc, screens: doc.screens.map((s) => ({ ...s, blocks: patchSt(s.blocks) })) },
          { selectId: blockId },
        );
        markDirty();
        return;
      }

      if (data.type === "de-block-quick-action") {
        if (viewModeRef.current !== "edit") return;
        const doc = inviteDocRef.current;
        const blockId = typeof data.blockId === "string" ? data.blockId : null;
        const act = typeof data.action === "string" ? data.action : null;
        if (!doc || doc.dirtyHtml || !blockId || !act) return;
        if (act === "delete") {
          removeBlock(blockId);
          return;
        }
        if (act === "duplicate") {
          duplicateBlock(blockId);
          return;
        }
        if (editsArmedRef.current) docHistoryRef.current.record(doc);
        const patchB = (blocks: InviteBlock[]): InviteBlock[] =>
          blocks.map((b) => {
            if (b.id === blockId) {
              const st = { ...(b.style ?? {}) };
              if (act === "align-left") st.textAlign = "left";
              else if (act === "align-center") st.textAlign = "center";
              else if (act === "align-right") st.textAlign = "right";
              else if (act === "scale-up" || act === "scale-down") {
                const cur = parseFloat(String(st.fontSize ?? "16").replace(/[^\d.]/g, "")) || 16;
                const nextPx = Math.max(10, Math.min(96, Math.round(cur + (act === "scale-up" ? 2 : -2))));
                st.fontSize = `${nextPx}px`;
              }
              return { ...b, style: st };
            }
            return b.children ? { ...b, children: patchB(b.children) } : b;
          });
        applyInviteDoc(
          { ...doc, screens: doc.screens.map((s) => ({ ...s, blocks: patchB(s.blocks) })) },
          { selectId: blockId },
        );
        markDirty();
        return;
      }

      if (data.type === "de-block-drop") {
        if (viewModeRef.current !== "edit") return;
        const doc = inviteDocRef.current;
        const blockId = typeof data.blockId === "string" ? data.blockId : null;
        const targetBlockId = typeof data.targetBlockId === "string" ? data.targetBlockId : null;
        const position = data.position as "before" | "after" | "inside" | undefined;
        if (!doc || doc.dirtyHtml || !blockId || !targetBlockId || blockId === targetBlockId) return;
        for (const screen of doc.screens) {
          const fromLoc = findBlockLocation(screen.blocks, blockId);
          const targetLoc = findBlockLocation(screen.blocks, targetBlockId);
          if (!fromLoc || !targetLoc) continue;
          const dropTarget: BlockDropTarget =
            position === "inside"
              ? { parentId: targetBlockId, index: targetLoc.block.children?.length ?? 0 }
              : position === "before"
                ? { parentId: targetLoc.parentId, index: targetLoc.index }
                : { parentId: targetLoc.parentId, index: targetLoc.index + 1 };
          moveBlock(screen.id, blockId, dropTarget, blockId);
          return;
        }
        return;
      }

      if (data.type === "de-block-edit" || data.type === "de-rsvp-edit") {
        if (viewModeRef.current !== "edit") return;
        setPanelKind(data.type === "de-rsvp-edit" ? "confirm" : ((data.kind as DeEditKind) ?? "text"));
        setPanelPath(typeof data.path === "string" ? data.path : null);
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [applyInviteDoc, duplicateBlock, markDirty, moveBlock, removeBlock, reorderBlock, selectBlock]);

  // Dismiss context menu / quickAdd on outside pointerdown.
  useEffect(() => {
    if (!ctxMenu && !quickAdd) return;
    const close = () => {
      setCtxMenu(null);
      setQuickAdd(null);
    };
    const t = window.setTimeout(() => window.addEventListener("pointerdown", close), 0);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", close);
    };
  }, [ctxMenu, quickAdd]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const live = liveRef.current;
      let html = live.baseHtml;
      let css = live.draftCss;
      let documentPayload = live.inviteDoc ?? project?.document;

      if (live.inviteDoc && !live.inviteDoc.dirtyHtml) {
        const nextDoc = live.nairi
          ? applyNairiToInviteDocument(live.inviteDoc, live.nairi, {
              mode: live.rsvpMode,
              confirmLabel: live.confirmLabel,
              whatsappPhone: live.whatsappPhone,
              whatsappMessage: live.whatsappMessage,
            })
          : live.inviteDoc;
        const compiled = compileInviteDocument(nextDoc);
        html = compiled.html;
        css = compiled.css;
        documentPayload = nextDoc;
        setInviteDoc(nextDoc);
        setBaseHtml(html);
        setDraftCss(css);
      } else if (live.nairi) {
        const nextCfg: NairiConfig = {
          ...live.nairi,
          whatsapp: {
            phone: live.whatsappPhone || live.nairi.whatsapp.phone,
            message: live.whatsappMessage || live.nairi.whatsapp.message,
          },
          ui: {
            ...live.nairi.ui,
            confirm: live.confirmLabel || live.nairi.ui.confirm || "CONFIRMAR ASISTENCIA",
          },
        };
        html = applyAudioToHtml(replaceNairiConfig(live.baseHtml, nextCfg), nextCfg);
      }

      return api.updateProject(pid, {
        name,
        slug,
        status,
        rsvp_mode: live.rsvpMode,
        whatsapp_phone: live.whatsappPhone || null,
        whatsapp_message: live.whatsappMessage || null,
        form_fields: formFields,
        html,
        css,
        ...(documentPayload ? { document: documentPayload } : {}),
      });
    },
    onSuccess: async (row) => {
      dirtyRef.current = false;
      setDirty(false);
      setSaveError(null);
      setSaveMsg("Guardado");
      queryClient.setQueryData(["de-project", pid], row);
      await queryClient.invalidateQueries({ queryKey: ["de-projects"] });
      window.setTimeout(() => setSaveMsg(null), 2500);
    },
    onError: (err) => {
      setSaveError(err instanceof ApiError ? err.message : "No se pudo guardar.");
    },
  });

  // Keyboard shortcuts (Ctrl+S, Ctrl+Z, Ctrl+Y, Ctrl+D, Delete, ArrowUp/Down, Escape).
  const keysRef = useRef({
    save: () => {},
    undo: undoInviteDoc,
    redo: redoInviteDoc,
    duplicate: duplicateBlock,
    remove: removeBlock,
    selectedBlockId,
  });
  keysRef.current = {
    save: () => {
      if (dirtyRef.current && !saveMutation.isPending) saveMutation.mutate();
    },
    undo: undoInviteDoc,
    redo: redoInviteDoc,
    duplicate: duplicateBlock,
    remove: removeBlock,
    selectedBlockId,
  };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const k = keysRef.current;
      const mod = e.ctrlKey || e.metaKey;
      const typing = isTypingTarget(e.target);
      const key = e.key.toLowerCase();

      if (mod && key === "s") {
        e.preventDefault();
        k.save();
        return;
      }
      if (viewModeRef.current === "preview") {
        if (key === "escape") setViewMode("edit");
        return;
      }
      if (mod && key === "z" && !e.shiftKey) {
        if (typing) return;
        e.preventDefault();
        k.undo();
        return;
      }
      if (mod && (key === "y" || (key === "z" && e.shiftKey))) {
        if (typing) return;
        e.preventDefault();
        k.redo();
        return;
      }
      if (mod && key === "d" && k.selectedBlockId) {
        if (typing) return;
        e.preventDefault();
        k.duplicate(k.selectedBlockId);
        return;
      }
      if (e.key === "Escape") {
        setPanel(null);
        setCtxMenu(null);
        setQuickAdd(null);
        setSelectedBlockId(null);
        setPanelKind(null);
        setPanelPath(null);
        return;
      }
      if (typing) return;
      if ((e.key === "Delete" || e.key === "Backspace") && k.selectedBlockId) {
        e.preventDefault();
        k.remove(k.selectedBlockId);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (!dirtyRef.current && !saveMutation.isPending) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveMutation.isPending]);

  const selectedLocation = useMemo(() => {
    if (!inviteDoc || !selectedBlockId) return null;
    for (const s of inviteDoc.screens) {
      const loc = findBlockLocation(s.blocks, selectedBlockId);
      if (loc) return { screen: s, loc };
    }
    return null;
  }, [inviteDoc, selectedBlockId]);

  const selectedBlock = selectedLocation?.loc.block ?? null;
  const inspectorOpen = Boolean(selectedBlock || panelKind) && viewMode === "edit";

  useEffect(() => {
    const node = editorRef.current;
    const viewportNode = viewportRef.current;
    if (!node || !viewportNode) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (entry.target === node) setEditorWidth(width);
        else setViewport({ width, height });
      }
    });
    observer.observe(node);
    observer.observe(viewportNode);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setPanel(compact ? null : "inspector");
  }, [compact, singlePanel]);

  /** Canva-style replace: bind path on Nairi and/or block.props.src. */
  const applyImageReplace = useCallback(
    (url: string) => {
      const block = selectedBlock;
      const bind = imageBindPath(block, panelPath);
      if (nairi) {
        handleNairiChange(setByPath(nairi, bind, url));
      }
      if (block && (block.type === "image" || block.props?.src != null)) {
        patchSelectedBlock({ props: { ...(block.props ?? {}), src: url } });
      }
    },
    [selectedBlock, panelPath, nairi, handleNairiChange, patchSelectedBlock],
  );

  const activeScreen = useMemo(() => {
    if (!inviteDoc) return null;
    return inviteDoc.screens.find((s) => s.role === screenRole) ?? inviteDoc.screens[0] ?? null;
  }, [inviteDoc, screenRole]);

  const screenOptions = useMemo(
    () =>
      inviteDoc?.screens.map((s) => ({
        id: s.role === "cover" ? "cover" : s.role === "content" ? "invite" : s.id,
        label: s.settings?.label?.trim() || (s.role === "cover" ? "Portada" : "Contenido"),
      })) ?? [
        { id: "cover", label: "Portada" },
        { id: "invite", label: "Contenido" },
      ],
    [inviteDoc],
  );

  const activeBlocksCount = useMemo(() => {
    if (!inviteDoc) return 0;
    const role = scene === "cover" ? "cover" : "content";
    const sc = inviteDoc.screens.find((s) => s.role === role);
    return sc ? flattenBlocks(sc.blocks).length : 0;
  }, [inviteDoc, scene]);

  const resolveDropTargetOnCanvas = useCallback((): BlockDropTarget | undefined => {
    const doc = inviteDocRef.current;
    if (!doc) return undefined;
    const role = sceneRef.current === "cover" ? "cover" : "content";
    const sc = doc.screens.find((s) => s.role === role);
    if (!sc) return undefined;
    const ext = externalDropRef.current;
    if (!ext.targetBlockId || ext.position === "end") {
      return { parentId: null, index: sc.blocks.length };
    }
    const loc = findBlockLocation(sc.blocks, ext.targetBlockId);
    if (!loc) return { parentId: null, index: sc.blocks.length };
    if (ext.position === "inside") {
      return { parentId: ext.targetBlockId, index: loc.block.children?.length ?? 0 };
    }
    if (ext.position === "before") {
      return { parentId: loc.parentId, index: loc.index };
    }
    return { parentId: loc.parentId, index: loc.index + 1 };
  }, []);

  const studioStatus =
    status === "published" ? "Publicado" : status === "archived" ? "Archivado" : "Borrador";
  const studioDate = (() => {
    const iso = nairi?.eventDateISO || project?.active_from;
    if (!iso) return null;
    const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00` : iso);
    if (Number.isNaN(date.getTime())) return null;
    const parts = new Intl.DateTimeFormat("es", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).formatToParts(date);
    const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    return `${pick("day")} · ${pick("month")} · ${pick("year")}`;
  })();

  function togglePreview() {
    setViewMode(viewMode === "edit" ? "preview" : "edit");
    if (compact) setPanel(null);
    setCtxMenu(null);
    setQuickAdd(null);
  }

  const preview = viewMode === "preview";
  const showLayers = !preview && (!singlePanel || panel === "layers");
  const showInspector = !preview && (!singlePanel || panel === "inspector");
  const saveLabel = saveMutation.isPending ? "Guardando…" : saveError ? "Reintentar" : dirty ? "Guardar" : saveMsg || "Guardado";

  return (
    <div
      ref={editorRef}
      className="hig-app editor-workspace flex min-h-0 flex-1 flex-col overflow-hidden bg-transparent text-[var(--shell-ink)]"
    >
      <header className="editor-header studio-panel">
        <div className="editor-document flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => void navigate(`/app/design/${pid}`)}
            className="editor-icon flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--shell-line)] bg-[var(--shell-field)] text-[var(--shell-muted)] hover:text-[var(--shell-ink)]"
            aria-label="Volver a Inicio"
            title="Volver a Inicio"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="editor-mark flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--shell-accent)] text-white">
            <LayoutDashboard size={16} />
          </span>
          <span className="flex min-w-0 items-center gap-1.5">
            <input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                markDirty();
              }}
              placeholder="Nombre del evento"
              aria-label="Nombre del evento"
              size={Math.max(4, name.length)}
              className="min-w-0 max-w-[12rem] truncate rounded-md bg-transparent text-[14px] leading-5 font-semibold"
            />
          </span>
          <span className="editor-status rounded-full border border-[var(--shell-line)] bg-[var(--shell-field)] px-2.5 py-0.5 text-[12px] leading-4 font-medium text-[var(--shell-muted)]">{studioStatus}</span>
        </div>

        <div className="editor-save flex min-w-0 items-center rounded-full border border-[var(--shell-line)] bg-[var(--shell-field)] px-1 py-1">
          {studioDate ? (
            <span className="editor-date px-2.5 font-mono text-[12px] text-[var(--shell-muted)] tabular-nums">{studioDate}</span>
          ) : null}
          {project?.public_path ? (
            <a
              href={project.public_path}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-w-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] text-[var(--shell-muted)] hover:bg-[var(--shell-fill)] hover:text-[var(--shell-ink)]"
            >
              <span className="max-w-36 truncate font-mono">/e/{previewSlug}</span>
              <ExternalLink size={13} className="shrink-0" />
            </a>
          ) : null}
          <button
            type="button"
            disabled={!dirty || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
            title={saveError ?? "Guardar (⌘/Ctrl+S)"}
            aria-label={saveLabel}
            aria-live="polite"
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 text-[12px] font-medium disabled:cursor-default",
              saveError ? "text-[var(--shell-danger)]" : dirty ? "bg-[var(--shell-accent)] text-white" : "text-[var(--shell-ok)]",
            )}
          >
            {saveError ? <CircleAlert size={16} /> : dirty ? <Save size={16} /> : <CheckCircle2 size={15} />}
            <span>{saveLabel}</span>
          </button>
        </div>

        <div className="editor-actions flex items-center justify-end gap-2">
          {singlePanel && !preview ? (
            <div className="editor-panel-switch flex rounded-full border border-[var(--shell-line)] bg-[var(--shell-field)] p-1" role="group" aria-label="Paneles">
              {([["layers", "Capas", PanelLeft], ["inspector", "Inspector", PanelRight]] as const).map(([id, label, Icon]) => (
                <button key={id} type="button" title={label} aria-label={label} aria-expanded={panel === id}
                  aria-controls={`editor-${id}`} onClick={() => setPanel(panel === id ? null : id)}
                  className="editor-icon grid size-8 place-items-center rounded-full text-[var(--shell-muted)] aria-expanded:bg-[var(--shell-fill)] aria-expanded:text-[var(--shell-ink)]">
                  <Icon size={17} />
                </button>
              ))}
            </div>
          ) : null}
          <div className="editor-modes inline-flex items-center rounded-full border border-[var(--shell-line)] bg-[var(--shell-field)] p-1" role="group" aria-label="Vista del estudio">
            <button
              type="button"
              className="rounded-full px-3 py-1 text-[12px] font-medium text-[var(--shell-muted)] hover:text-[var(--shell-ink)]"
              onClick={() => void navigate(`/app/design/${pid}`)}
            >
              Resumen
            </button>
            <span className="rounded-full bg-[var(--shell-fill)] px-3 py-1 text-[12px] font-medium text-[var(--shell-ink)] shadow-sm">
              {preview ? "Vista previa" : "Editor"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label="Compartir"
            className="editor-share inline-flex min-h-8 items-center justify-center gap-1.5 rounded-full bg-[var(--shell-accent)] px-4 py-1.5 text-[12px] font-semibold text-[var(--shell-on-accent)] shadow-sm"
          >
            <Share size={15} />
            <span>Compartir</span>
          </button>
        </div>
      </header>

      {/* Main Studio Area */}
      <div className="editor-studio relative min-h-0 flex-1" data-compact={compact}>
        {compact && !preview && panel ? (
          <button type="button" aria-label="Cerrar panel" className="editor-edge-control absolute inset-0 z-10 bg-black/30" onClick={() => setPanel(null)} />
        ) : null}
        <aside id="editor-layers" aria-label="Capas y pantallas" hidden={!showLayers} className="editor-layers-panel studio-panel">
          <div className="editor-history flex items-center justify-between gap-2 px-1">
            <span className="inline-flex items-center gap-2 text-[14px] font-semibold">
              <Layers size={17} className="text-[var(--shell-link)]" />
              Capas
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={!docHistory.canUndo}
                onClick={undoInviteDoc}
                aria-label="Deshacer"
                className="editor-edge-control flex size-7 items-center justify-center border border-[var(--shell-line)] bg-[var(--shell-field)] text-[var(--shell-muted)] disabled:opacity-35"
              >
                <Undo2 className="size-3.5" />
              </button>
              <button
                type="button"
                disabled={!docHistory.canRedo}
                onClick={redoInviteDoc}
                aria-label="Rehacer"
                className="editor-edge-control flex size-7 items-center justify-center border border-[var(--shell-line)] bg-[var(--shell-field)] text-[var(--shell-muted)] disabled:opacity-35"
              >
                <Redo2 className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label="Agregar bloque"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const curRole = scene === "cover" ? "cover" : "content";
                  const sc = inviteDoc?.screens.find((s) => s.role === curRole);
                  setQuickAdd({
                    x: r.left,
                    y: r.bottom + 8,
                    title: "Agregar componente",
                    target: { parentId: null, index: sc?.blocks.length ?? 0 },
                  });
                }}
                className="editor-edge-control flex size-7 items-center justify-center border border-[var(--shell-line)] bg-[var(--shell-field)] text-[var(--shell-link)]"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
            <div className="relative flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
              <LayersDndPanel
                studio
                document={inviteDoc}
                scene={scene}
                onScene={(next) => {
                  goScene(next);
                  setPanel(compact ? null : next === "share" ? "inspector" : "layers");
                }}
                selectedBlockId={selectedBlockId}
                onSelect={selectBlock}
                onReorderBlock={reorderBlock}
                onMoveBlock={moveBlock}
                onMoveBlockToScreen={moveBlockToScreen}
                onInsertComponent={addComponent}
                onInsertShared={addSharedImage}
                onDuplicateBlock={duplicateBlock}
                onToggleVisible={toggleBlockVisible}
                onRemoveBlock={removeBlock}
                onQuickAddAt={(target) =>
                  setQuickAdd({
                    x: 230,
                    y: 160,
                    title: "Agregar componente",
                    target,
                  })
                }
                onConfigureScreen={(role) => {
                  goScene(role === "cover" ? "cover" : "invite");
                  setTool("screen");
                  setPanel("inspector");
                }}
                onBackHome={() => void navigate(`/app/design/${pid}`)}
              />
            </div>
        </aside>

        {/* Center Visual Canvas */}
        <section aria-label="Lienzo de invitación" inert={compact && !preview && !!panel} className="studio-canvas relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {viewMode === "edit" && selectedBlock ? (
            <TextFormatToolbar
              block={selectedBlock}
              textValue={resolveBlockText(selectedBlock, nairi)}
              onTextChange={(value) => applyBlockText(selectedBlock, value)}
              onStyleChange={(partial) => {
                const next: Record<string, string | undefined> = {
                  ...(selectedBlock.style ?? {}),
                  ...partial,
                };
                for (const [k, v] of Object.entries(partial)) {
                  if (v == null || String(v).trim() === "") delete next[k];
                }
                patchSelectedBlock({
                  style: Object.keys(next).length ? (next as typeof selectedBlock.style) : undefined,
                });
              }}
              onDuplicate={() => duplicateBlock(selectedBlock.id)}
              onRemove={() => removeBlock(selectedBlock.id)}
            />
          ) : null}
          {/* Scene Switcher & Hints Bar */}
          <div className="editor-scenes flex shrink-0 items-center justify-between gap-2 text-xs">
            <div role="group" aria-label="Escenas" className="inline-flex items-center rounded-full border border-[var(--shell-line)] bg-[var(--shell-paper)] p-1 shadow-sm">
              {(
                [
                  ["cover", "Portada"],
                  ["invite", "Contenido"],
                  ["share", "Compartir"],
                ] as const
              ).map(([sc, lbl]) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => goScene(sc)}
                  aria-pressed={scene === sc}
                  className={cn(
                    "inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium transition",
                    scene === sc
                      ? "bg-[var(--shell-fill)] text-[var(--shell-ink)] shadow-sm"
                      : "text-[var(--shell-muted)] hover:text-[var(--shell-ink)]",
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
            {!preview && scene !== "share" ? (
              <button
                type="button"
                aria-label="Agregar bloque"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const curRole = scene === "cover" ? "cover" : "content";
                  const sc = inviteDoc?.screens.find((s) => s.role === curRole);
                  setQuickAdd({
                    x: r.left - 180,
                    y: r.bottom + 8,
                    title: `Agregar a ${scene === "cover" ? "Portada" : "Contenido"}`,
                    target: { parentId: null, index: sc?.blocks.length ?? 0 },
                  });
                }}
                className="editor-add inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--shell-line)] bg-[var(--shell-paper)] px-3 text-[12px] font-medium shadow-sm hover:bg-[var(--shell-field)]"
              >
                <Plus size={16} className="text-[var(--shell-link)]" />
                <span>Agregar bloque</span>
              </button>
            ) : null}
            {!showInspector ? (
              <button type="button" onClick={togglePreview} aria-label={preview ? "Volver a editar" : "Vista previa"}
                className="editor-play inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-amber-400 px-3 font-semibold text-zinc-950">
                {preview ? <Pencil size={15} /> : <Play size={15} fill="currentColor" />}
                <span>{preview ? "Volver a editar" : "Vista previa"}</span>
              </button>
            ) : null}
            </div>
          </div>

          <div
            ref={viewportRef}
            className="editor-viewport relative flex min-h-0 flex-1 overflow-auto overscroll-contain"
            onDragOver={(e) => {
              const types = [...e.dataTransfer.types];
              if (
                types.includes(DE_COMPONENT_DND) ||
                types.includes("application/x-de-shared-resource") ||
                types.includes("text/plain")
              ) {
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              const shared = readSharedDrag(e.dataTransfer) ?? draggingShared;
              if (shared) {
                setDraggingShared(null);
                setDraggingDef(null);
                postPreview({ type: "de-external-drag-leave" });
                addSharedImage(shared, resolveDropTargetOnCanvas());
                return;
              }
              const id =
                e.dataTransfer.getData(DE_COMPONENT_DND) || e.dataTransfer.getData("text/plain");
              const found = INVITE_COMPONENT_CATALOG.find((c) => c.id === id) ?? draggingDef;
              setDraggingDef(null);
              postPreview({ type: "de-external-drag-leave" });
              if (found) addComponent(found, resolveDropTargetOnCanvas());
            }}
          >
            {projectQuery.isLoading ? (
              <p className="m-auto text-sm text-[var(--color-muted)]">Cargando diseño…</p>
            ) : projectQuery.isError ? (
              <p className="m-auto text-sm text-[var(--color-coral)]">
                No se pudo cargar el evento.
              </p>
            ) : scene === "share" ? (
              <div className="relative mx-auto flex h-full w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-ivory)] shadow-lg">
                <ShareMetaPreview
                  title={shareMeta.title}
                  description={shareMeta.description}
                  imageUrl={shareMeta.imageUrl}
                  iconUrl={shareMeta.iconUrl}
                  siteName={shareMeta.siteName}
                  themeColor={shareMeta.themeColor}
                  pageUrl={shareMeta.pageUrl}
                />
              </div>
            ) : (
              <div className="relative m-auto flex shrink-0 flex-col items-center p-2">
                <span className="mb-2.5 rounded-full border border-[#3b82f6]/50 bg-[var(--shell-paper)] px-2.5 py-0.5 font-mono text-[12px] leading-4 text-[var(--editor-blue-label)] tabular-nums">
                  {scene === "cover" ? "Portada" : "Contenido"} · {canvasDim.w} × {canvasDim.h}
                </span>
                <div
                  className={cn("editor-frame relative shrink-0 border-2 shadow-2xl", preview ? "border-transparent" : "border-[#3b82f6]")}
                >
                {!preview ? <>
                <span className="absolute -top-1.5 -left-1.5 size-2.5 rounded-sm border-2 border-[#3b82f6] bg-[var(--shell-ink)]" />
                <span className="absolute -top-1.5 -right-1.5 size-2.5 rounded-sm border-2 border-[#3b82f6] bg-[var(--shell-ink)]" />
                <span className="absolute -bottom-1.5 -left-1.5 size-2.5 rounded-sm border-2 border-[#3b82f6] bg-[var(--shell-ink)]" />
                <span className="absolute -right-1.5 -bottom-1.5 size-2.5 rounded-sm border-2 border-[#3b82f6] bg-[var(--shell-ink)]" />
                </> : null}
                <div
                  className="editor-frame-inner relative overflow-hidden"
                  style={{
                    width: canvasDim.w * (zoom / 100),
                    height: canvasDim.h * (zoom / 100),
                  }}
                >
                <div
                  ref={iframeWrapRef}
                  className="invite-artboard relative origin-top-left overflow-hidden bg-white"
                  style={{
                    width: canvasDim.w,
                    height: canvasDim.h,
                    transform: `scale(${zoom / 100})`,
                  }}
                >
                  {iframeSrc ? (
                    <iframe
                      title={name || project?.name || "Invitación"}
                      src={iframeSrc}
                      className="block size-full border-0 bg-white invite-artboard"
                      sandbox={DE_IFRAME_SANDBOX}
                      allow="autoplay; encrypted-media"
                    />
                  ) : (
                    <p className="p-8 text-center text-sm text-[var(--color-muted)]">
                      Preparando vista…
                    </p>
                  )}

                  {/* Direct-to-visual drop overlay when dragging a component from palette */}
                  {(draggingDef || draggingShared) && viewMode === "edit" ? (
                    <div
                      className="absolute inset-0 z-30 cursor-copy bg-[var(--color-gold)]/5 ring-2 ring-inset ring-[var(--color-gold)]/60"
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        e.dataTransfer.dropEffect = "copy";
                        const rect = iframeWrapRef.current?.getBoundingClientRect();
                        if (!rect) return;
                        const scale = zoom / 100;
                        const x = (e.clientX - rect.left) / scale;
                        const y = (e.clientY - rect.top) / scale;
                        postPreview({ type: "de-external-drag-over", x, y });
                      }}
                      onDragLeave={(e) => {
                        e.stopPropagation();
                        postPreview({ type: "de-external-drag-leave" });
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const shared = readSharedDrag(e.dataTransfer) ?? draggingShared;
                        if (shared) {
                          setDraggingShared(null);
                          setDraggingDef(null);
                          postPreview({ type: "de-external-drag-leave" });
                          addSharedImage(shared, resolveDropTargetOnCanvas());
                          return;
                        }
                        const id =
                          e.dataTransfer.getData(DE_COMPONENT_DND) ||
                          e.dataTransfer.getData("text/plain");
                        const found =
                          INVITE_COMPONENT_CATALOG.find((c) => c.id === id) ?? draggingDef;
                        setDraggingDef(null);
                        postPreview({ type: "de-external-drag-leave" });
                        if (found) addComponent(found, resolveDropTargetOnCanvas());
                      }}
                    >
                      <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--color-ink)] px-3 py-1 text-xs font-semibold text-[var(--color-champagne)] shadow">
                        Suelta para insertar · {draggingShared?.title ?? draggingDef?.label}
                      </div>
                    </div>
                  ) : null}
                </div>
                </div>
                </div>
              </div>
            )}
          </div>

          {scene !== "share" ? (
            <div className="editor-dock studio-panel">
              <div className="inline-flex items-center gap-1" role="group" aria-label="Dispositivo">
                {(
                  [
                    ["phone", Smartphone, "Móvil"],
                    ["tablet", Tablet, "Tablet"],
                    ["desktop", Monitor, "Escritorio"],
                  ] as const
                ).map(([id, Icon, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { setDevice(id); setManualZoom(null); }}
                    title={lbl}
                    aria-label={lbl}
                    aria-pressed={device === id}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full",
                      device === id
                        ? "bg-[var(--shell-fill)] text-[var(--shell-ink)]"
                        : "text-[var(--shell-muted)] hover:text-[var(--shell-ink)]",
                    )}
                  >
                    <Icon size={16} />
                  </button>
                ))}
              </div>
              <span className="h-4 w-px bg-[var(--shell-line)]" />
              <div className="inline-flex items-center">
                <button type="button" disabled={zoom <= 10} onClick={() => setManualZoom(Math.max(10, zoom - 8))} aria-label="Alejar"><Minus size={15} /></button>
                <button type="button" onClick={() => setManualZoom(null)} aria-label={`${zoom} %, ajustar al lienzo`} title="Ajustar al lienzo" className="w-12 font-mono text-[12px] tabular-nums">{zoom}%</button>
                <button type="button" disabled={zoom >= 160} onClick={() => setManualZoom(Math.min(160, zoom + 8))} aria-label="Acercar"><Plus size={15} /></button>
              </div>
              <span className="editor-dock-info border-l border-[var(--shell-line)] pl-3 font-mono text-[12px] text-[var(--shell-muted)] tabular-nums">
                {scene === "cover" ? "Portada" : "Contenido"} · {activeBlocksCount} {activeBlocksCount === 1 ? "bloque" : "bloques"}
              </span>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                aria-label="Recargar vista previa"
                className="flex size-7 items-center justify-center rounded-full text-[var(--shell-muted)] hover:text-[var(--shell-ink)]"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          ) : null}
        </section>

        {/* Right Block Inspector */}
        <aside id="editor-inspector" aria-label="Herramientas y propiedades" hidden={!showInspector} className="editor-inspector studio-panel">
          <div className="editor-tools grid shrink-0 grid-cols-4 border border-[var(--shell-line)] bg-[var(--shell-field)]">
            {(
              [
                ["screen", "Ajustes", SlidersHorizontal],
                ["components", "Elementos", Shapes],
                ["uploads", "Subidos", CloudUpload],
                ["effects", "Efectos", Sparkles],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                title={label}
                aria-pressed={tool === id}
                onClick={() => setTool(tool === id ? "layers" : id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium leading-none",
                  tool === id
                    ? "bg-[var(--shell-fill)] text-[var(--shell-ink)]"
                    : "text-[var(--shell-muted)] hover:text-[var(--shell-ink)]",
                )}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>
          {tool !== "layers" ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              {tool === "components" ? (
                <ComponentsDndPanel
                  disabled={Boolean(inviteDoc?.dirtyHtml)}
                  onAdd={(def) => addComponent(def)}
                  onAddShared={(item) => addSharedImage(item)}
                  onDragStartComponent={(def) => setDraggingDef(def)}
                  onDragStartShared={(item) => setDraggingShared(toSharedDrag(item))}
                  onDragEndComponent={() => {
                    setDraggingDef(null);
                    setDraggingShared(null);
                    postPreview({ type: "de-external-drag-leave" });
                  }}
                  onClose={() => setTool("layers")}
                />
              ) : null}
              {tool === "uploads" ? (
                <MediaLibraryPanel
                  replaceMode={isImageReplaceTarget(selectedBlock, panelKind)}
                  replaceLabel={selectedBlock ? `Reemplazar · ${selectedBlock.type}` : undefined}
                  currentUrl={resolveSelectedImageUrl(selectedBlock, panelPath, nairi)}
                  onPick={(url) => applyImageReplace(url)}
                  onAddElement={(def) => {
                    addComponent(def);
                    setTool("components");
                  }}
                  onClose={() => setTool("layers")}
                />
              ) : null}
              {tool === "variables" ? (
                <VariablesPanel
                  variables={detectedVars}
                  syncKey={pid}
                  onLiveChange={applyVariablesLive}
                  onClose={() => setTool("layers")}
                />
              ) : null}
              {tool === "effects" ? (
                <EffectsPanel
                  value={inviteDoc?.effects ?? nairi?.effects ?? defaultVisualEffects()}
                  onChange={applyEffectsLive}
                  onClose={() => setTool("layers")}
                />
              ) : null}
              {tool === "screen" ? (
                <ScreenSettingsPanel
                  screen={activeScreen}
                  role={screenRole}
                  syncKey={`${pid}-${screenRole}`}
                  onRoleChange={(role) => goScene(role === "cover" ? "cover" : "invite")}
                  onLiveChange={(settings) => patchScreenSettings(screenRole, settings)}
                  rsvpMode={rsvpMode}
                  confirmLabel={confirmLabel}
                  whatsappPhone={whatsappPhone}
                  whatsappMessage={whatsappMessage}
                  formFields={formFields}
                  onRsvpMode={(v) => {
                    setRsvpMode(v);
                    markDirty();
                  }}
                  onConfirmLabel={(v) => {
                    setConfirmLabel(v);
                    markDirty();
                  }}
                  onWhatsappPhone={(v) => {
                    setWhatsappPhone(v);
                    markDirty();
                  }}
                  onWhatsappMessage={(v) => {
                    setWhatsappMessage(v);
                    markDirty();
                  }}
                  onFormFields={(v) => {
                    setFormFields(v);
                    markDirty();
                  }}
                  slug={slug}
                  status={status}
                  onSlug={(v) => {
                    setSlug(v);
                    markDirty();
                  }}
                  onStatus={(v) => {
                    setStatus(v);
                    markDirty();
                  }}
                  onClose={() => setTool("layers")}
                />
              ) : null}
              {tool === "code" ? (
                <CodePanel
                  html={previewHtml}
                  document={inviteDoc}
                  onCopySuccess={() => {
                    setSaveMsg("Copiado");
                    window.setTimeout(() => setSaveMsg(null), 1500);
                  }}
                  onClose={() => setTool("layers")}
                />
              ) : null}
            </div>
          ) : inspectorOpen ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <BlockInspectorPanel
              block={selectedBlock}
              palette={inviteDoc?.theme?.tokens ? [
                inviteDoc.theme.tokens.accent, inviteDoc.theme.tokens.paper,
                inviteDoc.theme.tokens.bg, inviteDoc.theme.tokens.ink,
              ] : []}
              kind={panelKind}
              path={panelPath}
              screens={screenOptions}
              nairi={nairi}
              onNairi={handleNairiChange}
              onPatchBlock={patchSelectedBlock}
              canUp={Boolean(selectedLocation && selectedLocation.loc.index > 0)}
              canDown={Boolean(
                selectedLocation &&
                  selectedLocation.loc.index < selectedLocation.loc.siblings.length - 1,
              )}
              onMoveDir={(dir) => {
                if (!selectedLocation) return;
                reorderBlock(
                  selectedLocation.screen.id,
                  selectedLocation.loc.block.id,
                  dir,
                  selectedLocation.loc.block.id,
                );
              }}
              onDuplicate={selectedBlock ? () => duplicateBlock(selectedBlock.id) : undefined}
              onRemove={selectedBlock ? () => removeBlock(selectedBlock.id) : undefined}
              rsvpMode={rsvpMode}
              confirmLabel={confirmLabel}
              whatsappPhone={whatsappPhone}
              whatsappMessage={whatsappMessage}
              formFields={formFields}
              eventName={name}
              slug={previewSlug}
              onRsvpMode={(v) => {
                setRsvpMode(v);
                markDirty();
              }}
              onConfirmLabel={(v) => {
                setConfirmLabel(v);
                markDirty();
              }}
              onWhatsappPhone={(v) => {
                setWhatsappPhone(v);
                markDirty();
              }}
              onWhatsappMessage={(v) => {
                setWhatsappMessage(v);
                markDirty();
              }}
              onFormFields={(v) => {
                setFormFields(v);
                markDirty();
              }}
              onOpenReplace={() => {
                setTool("uploads");
                setPanel("inspector");
              }}
              onClose={() => {
                setSelectedBlockId(null);
                setPanelKind(null);
                setPanelPath(null);
              }}
            />
          </div>
          ) : (
            <div className="m-auto flex flex-col items-center gap-2 px-5 text-center text-[13px] text-[var(--shell-muted)]">
              <Layers size={24} />
              <p>Selecciona un bloque en el lienzo o en Capas para editarlo.</p>
            </div>
          )}
          <div className="mt-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTool(tool === "variables" ? "layers" : "variables")}
              aria-pressed={tool === "variables"}
              className="editor-edge-control inline-flex h-8 flex-1 items-center justify-center gap-1 border border-[var(--shell-line)] bg-[var(--shell-field)] text-[12px] font-medium text-[var(--shell-muted)] hover:text-[var(--shell-ink)]"
            >
              <i className="ri-braces-line" aria-hidden />
              Variables
            </button>
            <button
              type="button"
              onClick={() => setTool(tool === "code" ? "layers" : "code")}
              aria-pressed={tool === "code"}
              className="editor-edge-control inline-flex h-8 flex-1 items-center justify-center gap-1 border border-[var(--shell-line)] bg-[var(--shell-field)] text-[12px] font-medium text-[var(--shell-muted)] hover:text-[var(--shell-ink)]"
            >
              <i className="ri-code-s-slash-line" aria-hidden />
              Código
            </button>
          </div>
          <div className="flex items-center gap-2 border-t border-[var(--shell-line)] pt-2">
            <button
              type="button"
              onClick={togglePreview}
              className="editor-edge-control inline-flex h-9 flex-1 items-center justify-center gap-1.5 bg-[#f59e0b] px-3 text-[12px] font-semibold text-[#131417]"
            >
              <Play size={14} fill="currentColor" />
              Vista previa
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedBlockId(null);
                setPanelKind(null);
                setPanelPath(null);
                setTool("layers");
                setManualZoom(null);
              }}
              className="editor-edge-control h-9 border border-[var(--shell-line)] bg-[var(--shell-field)] px-3 text-[12px] font-medium"
            >
              Restablecer
            </button>
          </div>
        </aside>
      </div>

      {/* Right-click Visual Context Menu */}
      {ctxMenu ? (
        <div
          role="menu"
          className="editor-menu fixed z-50 min-w-[13.5rem] border border-[var(--color-line)] bg-white text-xs shadow-2xl"
          style={{
            left: `clamp(12px, ${ctxMenu.x}px, 100vw - 15rem - 12px)`,
            top: `clamp(12px, ${ctxMenu.y}px, 100dvh - 24rem - 12px)`,
            maxHeight: "min(24rem, 100dvh - 24px)",
            width: "15rem",
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {ctxMenu.kind === "block" ? (
            <>
              <p className="truncate px-2 py-1 text-[10px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
                {ctxMenu.editKind
                  ? EDIT_KIND_LABEL[ctxMenu.editKind] ?? ctxMenu.label
                  : ctxMenu.label}
              </p>
              <CtxBtn
                icon="ri-edit-line"
                label="Editar propiedades"
                onClick={() => {
                  selectBlock(ctxMenu.blockId);
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon="ri-insert-row-top"
                label="Agregar arriba"
                onClick={() => {
                  setQuickAdd({
                    x: ctxMenu.x + 20,
                    y: ctxMenu.y,
                    title: "Agregar bloque arriba",
                    target: { parentId: ctxMenu.parentId, index: ctxMenu.index },
                  });
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon="ri-insert-row-bottom"
                label="Agregar abajo"
                onClick={() => {
                  setQuickAdd({
                    x: ctxMenu.x + 20,
                    y: ctxMenu.y,
                    title: "Agregar bloque abajo",
                    target: { parentId: ctxMenu.parentId, index: ctxMenu.index + 1 },
                  });
                  setCtxMenu(null);
                }}
              />
              {ctxMenu.isContainer ? (
                <CtxBtn
                  icon="ri-add-box-line"
                  label="Agregar dentro"
                  onClick={() => {
                    const loc = inviteDoc?.screens
                      .map((s) => findBlockLocation(s.blocks, ctxMenu.blockId))
                      .find(Boolean);
                    setQuickAdd({
                      x: ctxMenu.x + 20,
                      y: ctxMenu.y,
                      title: "Agregar dentro del contenedor",
                      target: {
                        parentId: ctxMenu.blockId,
                        index: loc?.block.children?.length ?? 0,
                      },
                    });
                    setCtxMenu(null);
                  }}
                />
              ) : null}
              <div className="my-1 h-px bg-[var(--color-line)]" />
              <div className="flex items-center gap-1 px-2 py-1">
                <span className="mr-auto text-[11px] text-[var(--color-muted)]">Alinear</span>
                {(
                  [
                    ["left", "ri-align-left"],
                    ["center", "ri-align-center"],
                    ["right", "ri-align-right"],
                  ] as const
                ).map(([al, ic]) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => {
                      if (!inviteDoc) return;
                      const screens = inviteDoc.screens.map((s) => ({
                        ...s,
                        blocks: patchBlockById(s.blocks, ctxMenu.blockId, {
                          style: {
                            ...(findBlockLocation(s.blocks, ctxMenu.blockId)?.block.style ?? {}),
                            textAlign: al,
                          },
                        }),
                      }));
                      applyInviteDoc({ ...inviteDoc, screens }, { selectId: ctxMenu.blockId });
                      markDirty();
                      setCtxMenu(null);
                    }}
                    className="rounded p-1 hover:bg-[var(--color-champagne)]"
                  >
                    <i className={ic} />
                  </button>
                ))}
              </div>
              <CtxBtn
                icon="ri-file-copy-line"
                label="Duplicar"
                shortcut="Ctrl+D"
                onClick={() => {
                  duplicateBlock(ctxMenu.blockId);
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon="ri-arrow-up-line"
                label="Subir"
                disabled={ctxMenu.index === 0}
                onClick={() => {
                  const sc = inviteDoc?.screens.find((s) =>
                    Boolean(findBlockLocation(s.blocks, ctxMenu.blockId)),
                  );
                  if (sc) reorderBlock(sc.id, ctxMenu.blockId, -1, ctxMenu.blockId);
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon="ri-arrow-down-line"
                label="Bajar"
                disabled={ctxMenu.index >= ctxMenu.siblingCount - 1}
                onClick={() => {
                  const sc = inviteDoc?.screens.find((s) =>
                    Boolean(findBlockLocation(s.blocks, ctxMenu.blockId)),
                  );
                  if (sc) reorderBlock(sc.id, ctxMenu.blockId, 1, ctxMenu.blockId);
                  setCtxMenu(null);
                }}
              />
              {ctxMenu.parentId ? (
                <CtxBtn
                  icon="ri-logout-box-r-line"
                  label="Sacar del contenedor"
                  onClick={() => {
                    const sc = inviteDoc?.screens.find((s) =>
                      Boolean(findBlockLocation(s.blocks, ctxMenu.blockId)),
                    );
                    if (sc) {
                      moveBlock(
                        sc.id,
                        ctxMenu.blockId,
                        { parentId: null, index: sc.blocks.length },
                        ctxMenu.blockId,
                      );
                    }
                    setCtxMenu(null);
                  }}
                />
              ) : null}
              <CtxBtn
                icon="ri-arrow-left-right-line"
                label={scene === "cover" ? "Mover a Contenido" : "Mover a Portada"}
                onClick={() => {
                  moveBlockToScreen(ctxMenu.blockId, scene === "cover" ? "content" : "cover");
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon={ctxMenu.hidden ? "ri-eye-line" : "ri-eye-off-line"}
                label={ctxMenu.hidden ? "Mostrar" : "Ocultar"}
                onClick={() => {
                  toggleBlockVisible(ctxMenu.blockId);
                  setCtxMenu(null);
                }}
              />
              <div className="my-1 h-px bg-[var(--color-line)]" />
              <CtxBtn
                icon="ri-delete-bin-line"
                label="Eliminar"
                danger
                onClick={() => removeBlock(ctxMenu.blockId)}
              />
            </>
          ) : (
            <>
              <p className="px-2 py-1 text-[10px] font-semibold tracking-wider text-[var(--color-muted)] uppercase">
                Lienzo · {scene === "cover" ? "Portada" : "Contenido"}
              </p>
              <CtxBtn
                icon="ri-add-circle-line"
                label="Agregar componente aquí"
                onClick={() => {
                  const role = scene === "cover" ? "cover" : "content";
                  const sc = inviteDoc?.screens.find((s) => s.role === role);
                  setQuickAdd({
                    x: ctxMenu.x,
                    y: ctxMenu.y,
                    title: "Agregar al lienzo",
                    target: { parentId: null, index: sc?.blocks.length ?? 0 },
                  });
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon="ri-arrow-left-right-line"
                label={scene === "cover" ? "Ir a Contenido" : "Ir a Portada"}
                onClick={() => {
                  goScene(scene === "cover" ? "invite" : "cover");
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon="ri-sliders-horizontal-line"
                label="Configurar pantalla"
                onClick={() => {
                  setTool("screen");
                  setPanel("inspector");
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon="ri-sparkling-2-line"
                label="Efectos visuales"
                onClick={() => {
                  setTool("effects");
                  setPanel("inspector");
                  setCtxMenu(null);
                }}
              />
              <CtxBtn
                icon="ri-braces-line"
                label="Variables del evento"
                onClick={() => {
                  setTool("variables");
                  setPanel("inspector");
                  setCtxMenu(null);
                }}
              />
            </>
          )}
        </div>
      ) : null}

      {/* Floating Quick Add Component Popover */}
      <QuickAddComponentPopover
        open={Boolean(quickAdd)}
        x={quickAdd?.x ?? 200}
        y={quickAdd?.y ?? 200}
        title={quickAdd?.title}
        onPick={(def) => {
          if (quickAdd) addComponent(def, quickAdd.target);
        }}
        onClose={() => setQuickAdd(null)}
      />

      {/* Share Modal */}
      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={name || project?.name || "Evento"}
        publicUrl={publicUrl}
        status={status}
        onStatusChange={(next) => {
          setStatus(next);
          markDirty();
        }}
        onOpenSharePreview={() => goScene("share")}
      />
    </div>
  );
}

function CtxBtn({
  icon,
  label,
  shortcut,
  disabled,
  danger,
  onClick,
}: {
  icon: string;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2 px-2 py-1.5 text-left transition disabled:opacity-40",
        danger
          ? "text-[var(--color-coral)] hover:bg-[var(--color-coral)]/10"
          : "text-[var(--color-ink)] hover:bg-[var(--color-champagne)]",
      )}
    >
      <i className={cn(icon, "text-sm")} />
      <span className="flex-1 truncate">{label}</span>
      {shortcut ? <span className="text-[10px] text-[var(--color-muted)]">{shortcut}</span> : null}
    </button>
  );
}
