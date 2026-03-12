"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import {
  Download,
  File,
  Folder,
  FolderOpen,
  Play,
  Monitor,
  Code2,
  ChevronRight,
  ChevronDown,
  X,
  Eye,
  PanelLeftClose,
  PanelLeftOpen,
  Smartphone,
  Tablet,
  RotateCcw,
  ExternalLink,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Globe,
  Loader2,
} from "lucide-react";
import JSZip from "jszip";

/* ── Monaco lazy-loaded (SSR-safe) ─────────────────────────── */
const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#1e1e1e] text-white/30 text-sm">
      Loading editor…
    </div>
  ),
});

/* ── Types ─────────────────────────────────────────────────── */
interface ParsedFile {
  path: string;
  language: string;
  content: string;
}

interface TreeNode {
  name: string;
  path: string;
  isFolder: boolean;
  children: TreeNode[];
  file?: ParsedFile;
}

/* ── Language detection ────────────────────────────────────── */
const EXT_TO_LANG: Record<string, string> = {
  ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript",
  py: "python", md: "markdown", json: "json", yaml: "yaml", yml: "yaml",
  css: "css", scss: "scss", html: "html", sql: "sql", sh: "shell",
  bash: "shell", dockerfile: "dockerfile", env: "plaintext", txt: "plaintext",
  go: "go", rs: "rust", java: "java", cpp: "cpp", c: "c", rb: "ruby",
  php: "php", swift: "swift", kt: "kotlin", cs: "csharp",
};

function detectLanguage(filename: string, fenceHint?: string): string {
  if (fenceHint) {
    const normalized = fenceHint.toLowerCase().trim();
    if (normalized === "js") return "javascript";
    if (normalized === "ts") return "typescript";
    if (EXT_TO_LANG[normalized]) return EXT_TO_LANG[normalized];
  }
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TO_LANG[ext] ?? "plaintext";
}

/* ── Parse code markdown into files ───────────────────────── */
export function parseCodeToFiles(code: string): ParsedFile[] {
  const files: ParsedFile[] = [];
  let match: RegExpExecArray | null;
  const covered = new Set<number>();

  // ── Pattern 1 (PRIORITY): file-path comment INSIDE the code fence ──
  //    ```python\n# src/models/user.py\n...\n```
  //    ```javascript\n// src/routes/api.js\n...\n```
  //    ```html\n<!-- public/index.html -->\n...\n```
  const insideCommentPattern =
    /```(\w*)\n\s*(?:\/\/|#|--|<!--)\s*([\w./\-]+\.[\w]+)\s*(?:-->)?\s*\n([\s\S]*?)```/g;
  while ((match = insideCommentPattern.exec(code)) !== null) {
    const [full, lang, path, content] = match;
    files.push({ path, language: detectLanguage(path, lang), content: content.trim() });
    for (let i = match.index; i < match.index + full.length; i++) covered.add(i);
  }

  // ── Pattern 2: file-path comment BEFORE the fence ──
  //    // src/app.ts\n```typescript\n...\n```
  const beforeFencePattern =
    /(?:\/\/|#|--|<!--)\s*([\w./\-]+\.[\w]+)\s*(?:-->)?\n+```(\w*)\n([\s\S]*?)```/g;
  while ((match = beforeFencePattern.exec(code)) !== null) {
    if (covered.has(match.index)) continue;
    const [full, path, lang, content] = match;
    files.push({ path, language: detectLanguage(path, lang), content: content.trim() });
    for (let i = match.index; i < match.index + full.length; i++) covered.add(i);
  }

  // ── Pattern 3: markdown heading with filename then code block ──
  //    ### `src/app.ts`\n```ts\n...\n```
  //    **src/app.ts**\n```ts\n...\n```
  const headingPattern =
    /(?:#{1,4}\s+[`*]*|[*]{1,2})([\w./\-]+\.[\w]+)[`*]*\s*[*]*\s*:?\n+```(\w*)\n([\s\S]*?)```/g;
  while ((match = headingPattern.exec(code)) !== null) {
    if (covered.has(match.index)) continue;
    const [full, path, lang, content] = match;
    files.push({ path, language: detectLanguage(path, lang), content: content.trim() });
    for (let i = match.index; i < match.index + full.length; i++) covered.add(i);
  }

  // ── Pattern 4: numbered list item with filename then code block ──
  //    1. **src/app.ts**\n```ts\n...\n```
  //    - `src/app.ts`:\n```ts\n...\n```
  const listItemPattern =
    /(?:\d+\.\s*|\-\s+)[`*]*([\w./\-]+\.[\w]+)[`*]*\s*:?\n+```(\w*)\n([\s\S]*?)```/g;
  while ((match = listItemPattern.exec(code)) !== null) {
    if (covered.has(match.index)) continue;
    const [full, path, lang, content] = match;
    files.push({ path, language: detectLanguage(path, lang), content: content.trim() });
    for (let i = match.index; i < match.index + full.length; i++) covered.add(i);
  }

  // ── Pattern 5 (fallback): standalone fenced blocks, infer name from first line ──
  if (files.length === 0) {
    const blockPattern = /```(\w+)?\n([\s\S]*?)```/g;
    let idx = 0;
    while ((match = blockPattern.exec(code)) !== null) {
      const lang = match[1] || "txt";
      let content = match[2].trim();
      if (!content) continue;

      // Try to extract filename from first line if it looks like a path
      const firstLine = content.split("\n")[0];
      const pathMatch = firstLine.match(
        /^\s*(?:\/\/|#|--|<!--)\s*([\w./\-]+\.[\w]+)\s*(?:-->)?$/
      );

      let path: string;
      if (pathMatch) {
        path = pathMatch[1];
        content = content.split("\n").slice(1).join("\n").trim();
      } else {
        const ext =
          lang === "typescript" || lang === "tsx" ? "ts"
          : lang === "javascript" || lang === "jsx" ? "js"
          : lang === "python" ? "py"
          : lang === "markdown" ? "md"
          : lang === "json" ? "json"
          : lang === "css" ? "css"
          : lang === "html" ? "html"
          : lang === "yaml" || lang === "yml" ? "yaml"
          : lang;
        path = `file-${idx + 1}.${ext}`;
      }
      files.push({ path, language: detectLanguage(path, lang), content });
      idx++;
    }
  }

  // De-duplicate by path (keep first occurrence)
  const seen = new Set<string>();
  return files.filter((f) => {
    if (seen.has(f.path)) return false;
    seen.add(f.path);
    return true;
  });
}

/* ── Build file tree ───────────────────────────────────────── */
function buildTree(files: ParsedFile[]): TreeNode[] {
  const root: TreeNode[] = [];
  for (const file of files) {
    const parts = file.path.split("/");
    let nodes = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      let node = nodes.find((n) => n.name === part);
      if (!node) {
        node = { name: part, path: parts.slice(0, i + 1).join("/"), isFolder: !isLast, children: [] };
        if (isLast) node.file = file;
        nodes.push(node);
      }
      nodes = node.children;
    }
  }
  return root;
}

/* ── Build preview HTML from parsed files ──────────────────── */
function buildPreviewHtml(files: ParsedFile[]): string {
  const htmlFile = files.find((f) => f.language === "html");
  const cssFiles = files.filter((f) => f.language === "css" || f.language === "scss");
  const jsFiles = files.filter((f) => f.language === "javascript");
  const tsFiles = files.filter((f) => f.language === "typescript" && !f.path.endsWith(".tsx"));

  if (htmlFile) {
    let src = htmlFile.content;
    const allCss = cssFiles.map((f) => f.content).join("\n");
    if (allCss && !src.includes("<style")) {
      src = src.includes("</head>")
        ? src.replace("</head>", `<style>\n${allCss}\n</style>\n</head>`)
        : `<style>\n${allCss}\n</style>\n` + src;
    }
    const allJs = [...jsFiles, ...tsFiles].map((f) => f.content).join("\n");
    if (allJs && !src.includes("<script")) {
      src = src.includes("</body>")
        ? src.replace("</body>", `<script>\n${allJs}\n</script>\n</body>`)
        : src + `\n<script>\n${allJs}\n</script>`;
    }
    return src;
  }

  // React/JSX/TSX preview
  const reactFiles = files.filter(
    (f) => f.path.endsWith(".tsx") || f.path.endsWith(".jsx") ||
      f.content.includes("React") || f.content.includes("useState") ||
      f.content.includes("export default")
  );
  if (reactFiles.length > 0) {
    const allCss = cssFiles.map((f) => f.content).join("\n");
    return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Preview</title>
<script src="https://cdn.tailwindcss.com"><\/script>
<script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"><\/script>
<script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"><\/script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:system-ui,-apple-system,sans-serif}${allCss}</style>
</head><body><div id="root"></div>
<script type="text/babel" data-type="module">
const {useState,useEffect,useRef,useCallback,useMemo,createContext,useContext,Fragment}=React;
${reactFiles.map((f) => f.content
      .replace(/^import\s+.*$/gm, "// import removed for preview")
      .replace(/^export\s+default\s+/gm, "const __DefaultExport__=")
      .replace(/^export\s+(?:const|function|class)\s+/gm, "const ")
    ).join("\n\n")}
const AppComponent=typeof App!=='undefined'?App:typeof __DefaultExport__!=='undefined'?__DefaultExport__:typeof Home!=='undefined'?Home:typeof Page!=='undefined'?Page:typeof Main!=='undefined'?Main:()=>React.createElement('div',{className:'p-8 text-center text-gray-500'},'No renderable component found');
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(AppComponent));
<\/script></body></html>`;
  }

  // CSS/JS only
  if (cssFiles.length > 0 || jsFiles.length > 0) {
    return `<!DOCTYPE html><html><head><style>${cssFiles.map((f) => f.content).join("\n")}</style></head><body><script>${jsFiles.map((f) => f.content).join("\n")}<\/script></body></html>`;
  }

  return "";
}

/* ── Device sizes ──────────────────────────────────────────── */
type DeviceSize = "desktop" | "tablet" | "mobile";
const DEVICE_WIDTHS: Record<DeviceSize, string> = { desktop: "100%", tablet: "768px", mobile: "375px" };

/* ── File Icon Color ───────────────────────────────────────── */
function getFileIconColor(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const m: Record<string, string> = {
    ts: "text-blue-400", tsx: "text-blue-400", js: "text-yellow-400", jsx: "text-yellow-400",
    css: "text-purple-400", scss: "text-pink-400", html: "text-orange-400", json: "text-yellow-300",
    py: "text-green-400", md: "text-white/50", go: "text-cyan-400", rs: "text-orange-300",
    java: "text-red-400", rb: "text-red-300", php: "text-indigo-400",
  };
  return m[ext] ?? "text-white/40";
}

/* ── Tree Item ─────────────────────────────────────────────── */
function TreeItem({ node, depth, selectedPath, onSelect }: {
  node: TreeNode; depth: number; selectedPath: string; onSelect: (file: ParsedFile) => void;
}) {
  const [open, setOpen] = useState(depth < 2);
  if (node.isFolder) {
    return (
      <div>
        <button
          className="w-full flex items-center gap-1 px-2 py-[3px] text-[12px] text-white/50 hover:text-white/80 hover:bg-white/[0.04] rounded transition-colors"
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          onClick={() => setOpen(!open)}
        >
          {open ? <ChevronDown className="w-3 h-3 shrink-0" /> : <ChevronRight className="w-3 h-3 shrink-0" />}
          {open ? <FolderOpen className="w-3.5 h-3.5 shrink-0 text-yellow-400/70" /> : <Folder className="w-3.5 h-3.5 shrink-0 text-yellow-400/70" />}
          <span className="truncate">{node.name}</span>
        </button>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.15 }}>
              {node.children.map((child) => <TreeItem key={child.path} node={child} depth={depth + 1} selectedPath={selectedPath} onSelect={onSelect} />)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
  const isSelected = node.path === selectedPath;
  return (
    <button
      className={`w-full flex items-center gap-1.5 px-2 py-[3px] text-[12px] rounded transition-colors ${isSelected ? "bg-[#37373d] text-white" : "text-white/50 hover:text-white/80 hover:bg-white/[0.04]"}`}
      style={{ paddingLeft: `${depth * 12 + 8}px` }}
      onClick={() => node.file && onSelect(node.file)}
    >
      <File className={`w-3 h-3 shrink-0 ${getFileIconColor(node.name)}`} />
      <span className="truncate">{node.name}</span>
    </button>
  );
}

/* ── File Tab ──────────────────────────────────────────────── */
function FileTab({ file, isActive, onClick, onClose }: {
  file: ParsedFile; isActive: boolean; onClick: () => void; onClose: () => void;
}) {
  const name = file.path.split("/").pop() ?? file.path;
  return (
    <button
      className={`group flex items-center gap-1.5 px-3 py-1.5 text-[12px] border-r border-[#252526] transition-colors shrink-0 ${
        isActive ? "bg-[#1e1e1e] text-white border-t-2 border-t-[#007ACC]" : "bg-[#2d2d2d] text-white/40 hover:text-white/60 border-t-2 border-t-transparent"
      }`}
      onClick={onClick}
    >
      <File className={`w-3 h-3 ${getFileIconColor(name)}`} />
      {name}
      <span
        className="ml-0.5 rounded hover:bg-white/10 p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={(e) => { e.stopPropagation(); onClose(); }}
      >
        <X className="w-2.5 h-2.5" />
      </span>
    </button>
  );
}

/* ═════════════════════════════════════════════════════════════
   CodeEditor — v0 / Lovable-style split IDE with live preview
   ═════════════════════════════════════════════════════════════ */
interface CodeEditorProps { code: string; idea?: string; }

export function CodeEditor({ code, idea }: CodeEditorProps) {
  const files = useMemo(() => parseCodeToFiles(code), [code]);
  const tree = useMemo(() => buildTree(files), [files]);

  const [selectedFile, setSelectedFile] = useState<ParsedFile>(() =>
    files[0] ?? { path: "output.md", language: "markdown", content: code }
  );
  const [openTabs, setOpenTabs] = useState<ParsedFile[]>(() =>
    files.length > 0 ? [files[0]] : [{ path: "output.md", language: "markdown", content: code }]
  );
  // view: "code" | "preview" | "split"
  const [view, setView] = useState<"code" | "preview" | "split">("code");
  const [showSidebar, setShowSidebar] = useState(true);
  const [deviceSize, setDeviceSize] = useState<DeviceSize>("desktop");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const previewKey = useRef(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const previewHtml = useMemo(() => buildPreviewHtml(files), [files]);
  const canPreview = previewHtml.length > 0;

  const selectFile = useCallback((file: ParsedFile) => {
    setSelectedFile(file);
    setOpenTabs((prev) => prev.some((t) => t.path === file.path) ? prev : [...prev, file]);
  }, []);

  const closeTab = useCallback((file: ParsedFile) => {
    setOpenTabs((prev) => {
      const next = prev.filter((t) => t.path !== file.path);
      return next.length === 0 ? prev : next;
    });
    if (selectedFile.path === file.path) {
      setSelectedFile((prev) => {
        const remaining = openTabs.filter((t) => t.path !== file.path);
        return remaining[remaining.length - 1] ?? prev;
      });
    }
  }, [selectedFile, openTabs]);

  const startPreview = useCallback((mode: "preview" | "split") => {
    setView(mode);
    setPreviewLoading(true);
    previewKey.current += 1;
    setTimeout(() => setPreviewLoading(false), 600);
  }, []);

  const reloadPreview = useCallback(() => {
    setPreviewLoading(true);
    previewKey.current += 1;
    setTimeout(() => setPreviewLoading(false), 400);
  }, []);

  const handleDownload = useCallback(async () => {
    setDownloading(true);
    try {
      const zip = new JSZip();
      const folderName = idea?.slice(0, 30).replace(/[^a-zA-Z0-9]/g, "-") || "yantrika-code";
      const folder = zip.folder(folderName);
      if (files.length > 0) {
        for (const file of files) folder?.file(file.path, file.content);
      } else {
        folder?.file("output.md", code);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${folderName}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }, [files, code, idea]);

  const openInNewTab = useCallback(() => {
    const blob = new Blob([previewHtml], { type: "text/html" });
    window.open(URL.createObjectURL(blob), "_blank");
  }, [previewHtml]);

  const copyCode = useCallback(async () => {
    await navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [selectedFile.content]);

  const showCodePanel = view === "code" || view === "split";
  const showPreviewPanel = view === "preview" || view === "split";

  const containerCls = isFullscreen
    ? "fixed inset-0 z-50 flex flex-col bg-[#1e1e1e]"
    : "flex flex-col h-[720px] rounded-xl border border-white/[0.08] bg-[#1e1e1e] overflow-hidden shadow-2xl shadow-black/40";

  return (
    <div className={containerCls}>
      {/* ═══ Top Toolbar ═══ */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-[#333] bg-[#181818] shrink-0">
        {/* Left */}
        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowSidebar(!showSidebar)} className="p-1.5 rounded hover:bg-white/[0.08] text-white/40 hover:text-white/70 transition-colors">
            {showSidebar ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>
          <div className="flex items-center gap-1.5 px-2">
            <div className="w-5 h-5 rounded bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center">
              <Code2 className="w-3 h-3 text-white" />
            </div>
            <span className="text-[11px] font-bold text-white/60 tracking-wide">YANTRIKA</span>
          </div>
          <div className="h-4 w-[1px] bg-white/[0.08] mx-1" />
          <span className="text-[11px] text-white/25">{files.length} file{files.length !== 1 ? "s" : ""}</span>
        </div>

        {/* Center: View Switcher */}
        <div className="flex items-center bg-[#0e0e0e] rounded-lg p-0.5 border border-white/[0.06]">
          <button onClick={() => setView("code")}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-[11px] font-medium transition-all ${view === "code" ? "bg-[#333] text-white" : "text-white/35 hover:text-white/60"}`}>
            <Code2 className="w-3.5 h-3.5" /> Code
          </button>
          <button onClick={() => canPreview && startPreview("split")} disabled={!canPreview}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-[11px] font-medium transition-all ${view === "split" ? "bg-[#333] text-white" : canPreview ? "text-white/35 hover:text-white/60" : "text-white/15 cursor-not-allowed"}`}>
            <Monitor className="w-3.5 h-3.5" /> Split
          </button>
          <button onClick={() => canPreview && startPreview("preview")} disabled={!canPreview}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md text-[11px] font-medium transition-all ${view === "preview" ? "bg-[#333] text-white" : canPreview ? "text-white/35 hover:text-white/60" : "text-white/15 cursor-not-allowed"}`}>
            <Eye className="w-3.5 h-3.5" /> Preview
          </button>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-0.5">
          {showPreviewPanel && (
            <>
              <div className="flex items-center gap-0.5 mr-1 bg-[#0e0e0e] rounded-md p-0.5 border border-white/[0.04]">
                {(["desktop", "tablet", "mobile"] as DeviceSize[]).map((d) => {
                  const Icon = d === "desktop" ? Monitor : d === "tablet" ? Tablet : Smartphone;
                  return (
                    <button key={d} onClick={() => setDeviceSize(d)}
                      className={`p-1 rounded transition-colors ${deviceSize === d ? "bg-white/[0.1] text-white" : "text-white/25 hover:text-white/50"}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
              <button onClick={reloadPreview} className="p-1.5 rounded hover:bg-white/[0.08] text-white/30 hover:text-white/70 transition-colors" title="Reload">
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button onClick={openInNewTab} className="p-1.5 rounded hover:bg-white/[0.08] text-white/30 hover:text-white/70 transition-colors" title="Open in new tab">
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
              <div className="h-4 w-[1px] bg-white/[0.06] mx-1" />
            </>
          )}
          <button onClick={handleDownload} disabled={downloading}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md hover:bg-white/[0.08] text-white/40 hover:text-white/70 text-[11px] font-medium transition-colors">
            <Download className="w-3.5 h-3.5" />{downloading ? "…" : "Export"}
          </button>
          <button onClick={() => setIsFullscreen(!isFullscreen)} className="p-1.5 rounded hover:bg-white/[0.08] text-white/30 hover:text-white/70 transition-colors">
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* ═══ Main Body ═══ */}
      <div className="flex flex-1 overflow-hidden">
        {/* ─── Sidebar ─── */}
        <AnimatePresence>
          {showSidebar && showCodePanel && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 220, opacity: 1 }} exit={{ width: 0, opacity: 0 }} transition={{ duration: 0.2 }}
              className="shrink-0 border-r border-[#333] bg-[#181818] overflow-hidden flex flex-col">
              <div className="px-4 py-2 text-[10px] font-bold text-white/25 uppercase tracking-[0.15em] border-b border-[#333]">
                Explorer
              </div>
              <div className="flex-1 overflow-y-auto py-1">
                {tree.map((node) => <TreeItem key={node.path} node={node} depth={0} selectedPath={selectedFile.path} onSelect={selectFile} />)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── Code Editor Panel ─── */}
        {showCodePanel && (
          <div className={`flex flex-col overflow-hidden ${view === "split" ? "w-1/2 border-r border-[#333]" : "flex-1"}`}>
            {/* File tabs */}
            <div className="flex items-center border-b border-[#333] bg-[#252526] overflow-x-auto shrink-0 scrollbar-none">
              {openTabs.map((tab) => (
                <FileTab key={tab.path} file={tab} isActive={tab.path === selectedFile.path} onClick={() => setSelectedFile(tab)} onClose={() => closeTab(tab)} />
              ))}
              <div className="flex-1" />
              <button onClick={copyCode} className="flex items-center gap-1 px-2 py-1 mr-1 text-[11px] rounded hover:bg-white/[0.08] text-white/30 hover:text-white/60 transition-colors">
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              </button>
            </div>
            {/* Editor */}
            <div className="flex-1 overflow-hidden">
              <MonacoEditor
                height="100%"
                language={selectedFile.language}
                value={selectedFile.content}
                theme="vs-dark"
                options={{
                  readOnly: true,
                  minimap: { enabled: view !== "split", size: "proportional" },
                  fontSize: 13,
                  lineHeight: 22,
                  scrollBeyondLastLine: false,
                  wordWrap: "on",
                  renderLineHighlight: "line",
                  cursorBlinking: "smooth",
                  smoothScrolling: true,
                  contextmenu: false,
                  folding: true,
                  bracketPairColorization: { enabled: true },
                  guides: { bracketPairs: true, indentation: true },
                  padding: { top: 12, bottom: 12 },
                  renderWhitespace: "selection",
                }}
              />
            </div>
          </div>
        )}

        {/* ─── Preview Panel ─── */}
        {showPreviewPanel && (
          <div className={`flex flex-col overflow-hidden ${view === "split" ? "w-1/2" : "flex-1"}`}>
            {/* Browser chrome bar */}
            <div className="flex items-center gap-2 px-3 py-2 bg-[#f8f8f8] dark:bg-[#1a1a1a] border-b border-[#333] shrink-0">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
                <div className="w-3 h-3 rounded-full bg-[#28c840]" />
              </div>
              <div className="flex-1 flex items-center gap-2 bg-[#0e0e0e] rounded-lg border border-white/[0.06] px-3 py-1.5 text-[12px] text-white/40 mx-2">
                <Globe className="w-3 h-3 text-white/25" />
                <span className="truncate">
                  localhost:3000/{idea?.slice(0, 40).replace(/\s+/g, "-").toLowerCase() || "preview"}
                </span>
              </div>
              <button onClick={reloadPreview} className="p-1.5 rounded hover:bg-white/[0.08] text-white/30 hover:text-white/60 transition-colors">
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
            {/* Preview iframe */}
            <div className="flex-1 flex items-start justify-center overflow-auto bg-[#0e0e0e] relative">
              {previewLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#0e0e0e] z-20">
                  <div className="flex flex-col items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-full border-2 border-purple-500/30 border-t-purple-500 animate-spin" />
                    </div>
                    <span className="text-[12px] text-white/30">Building preview…</span>
                  </div>
                </div>
              )}
              <div className="h-full transition-all duration-300 bg-white"
                style={{
                  width: DEVICE_WIDTHS[deviceSize],
                  maxWidth: "100%",
                  ...(deviceSize !== "desktop" ? { margin: "16px auto", borderRadius: "12px", height: "calc(100% - 32px)", overflow: "hidden", boxShadow: "0 0 0 1px rgba(0,0,0,0.1), 0 25px 50px -12px rgba(0,0,0,0.5)" } : {}),
                }}>
                <iframe
                  key={previewKey.current}
                  ref={iframeRef}
                  srcDoc={previewHtml}
                  title="Live Preview"
                  sandbox="allow-scripts allow-modals"
                  className="w-full h-full border-0"
                  onLoad={() => setPreviewLoading(false)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Empty preview placeholder when can't preview */}
        {view === "preview" && !canPreview && (
          <div className="flex-1 flex items-center justify-center bg-[#0e0e0e]">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-white/[0.03] flex items-center justify-center border border-white/[0.06]">
                <Monitor className="w-8 h-8 text-white/15" />
              </div>
              <div>
                <p className="text-sm font-medium text-white/30">No preview available</p>
                <p className="text-xs text-white/15 mt-1">Generate HTML, CSS, or React code to see a live preview</p>
              </div>
              <button onClick={() => setView("code")} className="text-xs text-purple-400 hover:text-purple-300 transition-colors">
                ← Back to code
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ═══ Status Bar ═══ */}
      <div className="flex items-center justify-between px-3 py-1 border-t border-[#333] bg-[#007ACC] text-white text-[11px] shrink-0">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 font-medium">
            <Code2 className="w-3 h-3" />
            {selectedFile.language}
          </span>
          <span className="text-white/60">{selectedFile.path}</span>
          <span className="text-white/40">UTF-8</span>
        </div>
        <div className="flex items-center gap-3">
          {canPreview && view === "code" && (
            <button onClick={() => startPreview("split")} className="flex items-center gap-1 hover:text-white/90 transition-colors">
              <Play className="w-3 h-3" /> Run Preview
            </button>
          )}
          {(view === "preview" || view === "split") && (
            <span className="flex items-center gap-1 text-emerald-200">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
            </span>
          )}
          <span className="text-white/60">{files.length} file{files.length !== 1 ? "s" : ""}</span>
          <span className="text-white/40">Yantrika AI</span>
        </div>
      </div>
    </div>
  );
}
