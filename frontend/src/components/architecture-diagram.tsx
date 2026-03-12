"use client";

import { useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Layers, Network } from "lucide-react";

/* ── ReactFlow lazy-loaded (SSR-safe) ─────────────────────── */
const ReactFlow = dynamic(
  () => import("reactflow").then((m) => m.default),
  { ssr: false, loading: () => <DiagramSkeleton /> }
);
const Background = dynamic(
  () => import("reactflow").then((m) => m.Background),
  { ssr: false }
);
const Controls = dynamic(
  () => import("reactflow").then((m) => m.Controls),
  { ssr: false }
);
const MiniMap = dynamic(
  () => import("reactflow").then((m) => m.MiniMap),
  { ssr: false }
);

import "reactflow/dist/style.css";

/* ── Types ─────────────────────────────────────────────────── */
interface FlowNode {
  id: string;
  type: "input" | "output" | "default";
  data: { label: string };
  position: { x: number; y: number };
  style?: Record<string, string | number>;
}

interface FlowEdge {
  id: string;
  source: string;
  target: string;
  animated?: boolean;
  style?: Record<string, string | number>;
  label?: string;
}

/* ── Colors per layer ──────────────────────────────────────── */
const LAYER_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  client:     { bg: "#1a1040", border: "#7c3aed", text: "#c4b5fd" },
  frontend:   { bg: "#1a1040", border: "#7c3aed", text: "#c4b5fd" },
  gateway:    { bg: "#0f2040", border: "#2563eb", text: "#93c5fd" },
  api:        { bg: "#0f2040", border: "#2563eb", text: "#93c5fd" },
  backend:    { bg: "#0f2040", border: "#2563eb", text: "#93c5fd" },
  service:    { bg: "#102010", border: "#16a34a", text: "#86efac" },
  database:   { bg: "#401010", border: "#dc2626", text: "#fca5a5" },
  db:         { bg: "#401010", border: "#dc2626", text: "#fca5a5" },
  cache:      { bg: "#401020", border: "#e11d48", text: "#fda4af" },
  queue:      { bg: "#201000", border: "#d97706", text: "#fcd34d" },
  message:    { bg: "#201000", border: "#d97706", text: "#fcd34d" },
  storage:    { bg: "#201000", border: "#d97706", text: "#fcd34d" },
  auth:       { bg: "#102040", border: "#0891b2", text: "#67e8f9" },
  external:   { bg: "#202020", border: "#6b7280", text: "#d1d5db" },
  default:    { bg: "#0c0c18", border: "#6d28d9", text: "#a78bfa" },
};

function getLayerColor(label: string) {
  const lower = label.toLowerCase();
  const colorEntries = Object.entries(LAYER_COLORS) as Array<[string, typeof LAYER_COLORS[keyof typeof LAYER_COLORS]]>;
  for (let ci = 0; ci < colorEntries.length; ci++) {
    const [key, val] = colorEntries[ci];
    if (lower.includes(key)) return val;
  }
  return LAYER_COLORS.default;
}

/* ── Parse architecture markdown into nodes/edges ─────────── */
function parseHLD(md: string): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  const seen = new Set<string>();

  // Extract all tech stack items, system components, API names, data models
  const patterns = [
    // Bold items: **Component Name**
    /\*\*([^*]+)\*\*/g,
    // Bullet headings: - ComponentName:
    /^\s*[-*]\s+([A-Z][a-zA-Z /]+)(?:\s*[-:–])/gm,
    // Numbered items: 1. Component Name
    /^\s*\d+\.\s+\*?\*?([A-Z][a-zA-Z /]+)\*?\*?/gm,
    // Heading-level sections: ## Component
    /^#{1,3}\s+(.+)/gm,
  ];

  const rawItems: string[] = [];
  for (const pattern of patterns) {
    let m: RegExpExecArray | null;
    const re = new RegExp(pattern.source, pattern.flags);
    while ((m = re.exec(md)) !== null) {
      const item = m[1].trim().replace(/[*_`]/g, "");
      if (item.length > 2 && item.length < 50 && !item.includes("\n")) {
        rawItems.push(item);
      }
    }
  }

  // Deduplicate and filter noise-words
  const stopWords = new Set(["the", "a", "an", "and", "or", "of", "for", "with", "in", "on", "at", "to", "is", "be"]);
  const unique = Array.from(new Set(rawItems))
    .filter((s) => !stopWords.has(s.toLowerCase()))
    .slice(0, 20); // cap at 20 nodes

  // Categorize into layers
  const frontendNodes: string[] = [];
  const backendNodes: string[] = [];
  const dataNodes: string[] = [];
  const infraNodes: string[] = [];

  for (const item of unique) {
    const lower = item.toLowerCase();
    if (/react|next|vue|angular|frontend|ui|client|browser|mobile|ios|android/.test(lower)) {
      frontendNodes.push(item);
    } else if (/database|postgres|mongo|mysql|redis|cache|db|sql|elastic|dynamo|firestore/.test(lower)) {
      dataNodes.push(item);
    } else if (/aws|docker|kubernetes|nginx|cdn|proxy|load.?balance|queue|kafka|rabbitmq|s3|deploy/.test(lower)) {
      infraNodes.push(item);
    } else {
      backendNodes.push(item);
    }
  }

  const LANE_X = { frontend: 80, backend: 380, data: 680, infra: 980 };
  const nodeId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "_");

  function addNodes(items: string[], lane: keyof typeof LANE_X, type: FlowNode["type"]) {
    const x = LANE_X[lane];
    items.forEach((item, i) => {
      const id = nodeId(item);
      if (seen.has(id)) return;
      seen.add(id);
      const color = getLayerColor(item);
      nodes.push({
        id,
        type,
        data: { label: item },
        position: { x, y: 80 + i * 110 },
        style: {
          background: color.bg,
          border: `1px solid ${color.border}`,
          color: color.text,
          borderRadius: 10,
          padding: "10px 16px",
          fontSize: 12,
          fontWeight: 500,
          boxShadow: `0 0 12px ${color.border}44`,
          minWidth: 140,
        },
      });
    });
  }

  addNodes(frontendNodes, "frontend", "input");
  addNodes(backendNodes, "backend", "default");
  addNodes(dataNodes, "data", "output");
  addNodes(infraNodes, "infra", "default");

  // Auto-wire: frontend → backend, backend → data, backend → infra
  const fe = frontendNodes.map(nodeId).filter((id) => seen.has(id));
  const be = backendNodes.map(nodeId).filter((id) => seen.has(id));
  const da = dataNodes.map(nodeId).filter((id) => seen.has(id));
  const inf = infraNodes.map(nodeId).filter((id) => seen.has(id));

  let edgeIdx = 0;
  function wire(sources: string[], targets: string[], lbl?: string) {
    for (const s of sources.slice(0, 2)) {
      for (const t of targets.slice(0, 3)) {
        edges.push({
          id: `e${edgeIdx++}`,
          source: s,
          target: t,
          animated: true,
          label: lbl,
          style: { stroke: "#6d28d9", strokeWidth: 1.5 },
        });
      }
    }
  }

  if (fe.length && be.length) wire(fe, be, "HTTP/REST");
  if (be.length && da.length) wire(be, da, "Query");
  if (be.length && inf.length) wire(be, inf);

  // Edge case: all went to backend — split vertically
  if (nodes.length === be.length && be.length > 3) {
    const half = Math.ceil(be.length / 2);
    const left = be.slice(0, half);
    const right = be.slice(half);
    left.forEach((id) => {
      const n = nodes.find((n) => n.id === id);
      if (n) n.position.x = 200;
    });
    right.forEach((id) => {
      const n = nodes.find((n) => n.id === id);
      if (n) n.position.x = 500;
    });
    for (let i = 0; i < left.length - 1; i++) {
      edges.push({ id: `ev${i}`, source: left[i], target: left[i + 1], style: { stroke: "#374151" } });
    }
  }

  return { nodes, edges };
}

/* ── Loading skeleton ──────────────────────────────────────── */
function DiagramSkeleton() {
  return (
    <div className="flex items-center justify-center h-full bg-[#0c0c18] text-white/20 text-sm gap-2">
      <Network className="w-4 h-4 animate-pulse" />
      Loading diagram…
    </div>
  );
}

/* ── Main component ────────────────────────────────────────── */
interface ArchitectureDiagramProps {
  architecture: string;
}

export function ArchitectureDiagram({ architecture }: ArchitectureDiagramProps) {
  const { nodes, edges } = useMemo(() => parseHLD(architecture), [architecture]);

  if (nodes.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-6"
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center">
          <Layers className="w-3.5 h-3.5 text-white" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">System Architecture Diagram</h3>
          <p className="text-[11px] text-white/30">{nodes.length} components · auto-generated from HLD</p>
        </div>
      </div>

      {/* Flow canvas */}
      <div
        className="rounded-xl border border-white/[0.08] overflow-hidden"
        style={{ height: Math.max(420, nodes.length * 60) }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
          defaultViewport={{ x: 0, y: 0, zoom: 0.85 }}
        >
          <Background color="#ffffff08" gap={24} />
          <Controls
            className="[&_button]:bg-[#1e1e2e] [&_button]:border-white/10 [&_button]:text-white/50 [&_button:hover]:bg-[#2a2a3e]"
          />
          <MiniMap
            nodeColor={(n) => n.style?.border as string ?? "#6d28d9"}
            maskColor="#0c0c1888"
            style={{ background: "#0c0c18", border: "1px solid #ffffff10" }}
          />
        </ReactFlow>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mt-2.5">
        {[
          { label: "Frontend / Client", color: "#7c3aed" },
          { label: "Backend / Services", color: "#2563eb" },
          { label: "Database / Storage", color: "#dc2626" },
          { label: "Infrastructure", color: "#d97706" },
        ].map(({ label, color }) => (
          <div key={label} className="flex items-center gap-1.5 text-[11px] text-white/40">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color + "33", border: `1px solid ${color}` }} />
            {label}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
