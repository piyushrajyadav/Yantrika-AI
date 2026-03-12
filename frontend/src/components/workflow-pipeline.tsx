"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Code2,
  FileText,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  TestTube2,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, WorkflowResponse } from "@/lib/api";
import { ResultsViewer } from "@/components/results-viewer";

/* ────────── Types ────────── */
type NodeStatus = "idle" | "running" | "done";

interface AgentNode {
  id: string;
  title: string;
  role: string;
  icon: React.ElementType;
  gradient: string;
  glowColor: string;
  shadowColor: string;
  tasks: string[];
}

/* ────────── Agent Data ────────── */
const agentNodes: AgentNode[] = [
  {
    id: "pm",
    title: "Product Manager",
    role: "Requirement Analysis",
    icon: FileText,
    gradient: "from-violet-500 to-purple-600",
    glowColor: "rgba(139, 92, 246, 0.6)",
    shadowColor: "rgba(139, 92, 246, 0.25)",
    tasks: ["Parsing project brief", "Extracting features", "Writing user stories", "Defining acceptance criteria"],
  },
  {
    id: "arch",
    title: "System Architect",
    role: "System Design",
    icon: Layers,
    gradient: "from-pink-500 to-rose-600",
    glowColor: "rgba(236, 72, 153, 0.6)",
    shadowColor: "rgba(236, 72, 153, 0.25)",
    tasks: ["Selecting tech stack", "Designing data models", "Mapping API endpoints", "Planning microservices"],
  },
  {
    id: "dev",
    title: "Developer",
    role: "Code Generation",
    icon: Code2,
    gradient: "from-cyan-400 to-blue-600",
    glowColor: "rgba(34, 211, 238, 0.6)",
    shadowColor: "rgba(34, 211, 238, 0.25)",
    tasks: ["Scaffolding project", "Implementing modules", "Building components", "Integrating APIs"],
  },
  {
    id: "qa",
    title: "QA Tester",
    role: "Quality Assurance",
    icon: TestTube2,
    gradient: "from-emerald-400 to-green-600",
    glowColor: "rgba(52, 211, 153, 0.6)",
    shadowColor: "rgba(52, 211, 153, 0.25)",
    tasks: ["Writing unit tests", "Creating integration tests", "Running coverage check", "Validating edge cases"],
  },
];

/* ────────── Animated connector line between nodes ────────── */
function ConnectorLine({
  status,
  fromColor,
  toColor,
}: {
  status: "idle" | "active" | "done";
  fromColor: string;
  toColor: string;
}) {
  return (
    <div className="flex-1 flex items-center justify-center px-1 min-w-[60px]">
      <svg width="100%" height="40" viewBox="0 0 120 40" preserveAspectRatio="none" className="overflow-visible">
        <defs>
          <linearGradient id={`grad-${fromColor}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={fromColor} stopOpacity={status === "idle" ? 0.1 : 0.8} />
            <stop offset="100%" stopColor={toColor} stopOpacity={status === "idle" ? 0.1 : 0.8} />
          </linearGradient>
        </defs>

        {/* Base line */}
        <motion.line
          x1="0" y1="20" x2="120" y2="20"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Animated progress line */}
        <motion.line
          x1="0" y1="20" x2="120" y2="20"
          stroke={`url(#grad-${fromColor})`}
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{
            pathLength: status === "idle" ? 0 : 1,
            opacity: status === "idle" ? 0 : 1,
          }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          style={{ pathLength: 0 }}
        />

        {/* Traveling energy particle */}
        {status === "active" && (
          <motion.circle
            r="4"
            fill={fromColor}
            filter="url(#particle-glow)"
            initial={{ cx: 0, cy: 20, opacity: 0 }}
            animate={{
              cx: [0, 120],
              opacity: [0, 1, 1, 0],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}

        {/* Glow filter for particle */}
        <defs>
          <filter id="particle-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Done checkmark dots */}
        {status === "done" && (
          <>
            <motion.circle
              cx="60" cy="20" r="2"
              fill={fromColor}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.6 }}
              transition={{ delay: 0.3 }}
            />
          </>
        )}
      </svg>
    </div>
  );
}

/* ────────── Typing dots ────────── */
function TypingDots() {
  return (
    <span className="inline-flex gap-[2px] ml-0.5">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-[3px] h-[3px] rounded-full bg-current"
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}

/* ────────── Orbiting ring around active node ────────── */
function OrbitRing({ color }: { color: string }) {
  return (
    <motion.div
      className="absolute -inset-3 rounded-2xl pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <motion.rect
          x="1" y="1" width="98" height="98" rx="16"
          fill="none"
          stroke={color}
          strokeWidth="1"
          strokeDasharray="8 4"
          initial={{ strokeDashoffset: 0 }}
          animate={{ strokeDashoffset: -24 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          opacity={0.4}
        />
      </svg>
    </motion.div>
  );
}

/* ────────── Single Glowing Agent Node ────────── */
function GlowNode({
  agent,
  status,
  index,
}: {
  agent: AgentNode;
  status: NodeStatus;
  index: number;
}) {
  const [taskIdx, setTaskIdx] = useState(0);

  useEffect(() => {
    if (status !== "running") { setTaskIdx(0); return; }
    const interval = setInterval(() => {
      setTaskIdx((p) => (p + 1) % agent.tasks.length);
    }, 1500);
    return () => clearInterval(interval);
  }, [status, agent.tasks.length]);

  const isActive = status === "running";
  const isDone = status === "done";

  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        delay: index * 0.12 + 0.2,
        duration: 0.6,
        type: "spring",
        stiffness: 100,
      }}
      className="relative flex-shrink-0"
      style={{ width: 190 }}
    >
      {/* Outer glow halo */}
      <motion.div
        className="absolute -inset-4 rounded-3xl pointer-events-none"
        animate={{
          boxShadow: isActive
            ? `0 0 60px -5px ${agent.shadowColor}, 0 0 120px -10px ${agent.shadowColor}`
            : isDone
            ? `0 0 30px -8px ${agent.shadowColor}`
            : "0 0 0px 0px transparent",
        }}
        transition={{ duration: 0.6 }}
      />

      {/* Gradient border glow */}
      <motion.div
        className={`absolute -inset-[1.5px] rounded-2xl bg-gradient-to-br ${agent.gradient}`}
        animate={{
          opacity: isActive ? 0.7 : isDone ? 0.4 : 0,
        }}
        transition={{ duration: 0.5 }}
        style={{ filter: "blur(1px)" }}
      />

      {/* Orbiting dashes when active */}
      <AnimatePresence>
        {isActive && <OrbitRing color={agent.glowColor} />}
      </AnimatePresence>

      {/* Card body */}
      <div
        className={`relative rounded-2xl bg-[#0a0a12]/95 backdrop-blur-2xl border transition-all duration-500 overflow-hidden ${
          isActive
            ? "border-white/[0.15]"
            : isDone
            ? "border-white/[0.1]"
            : "border-white/[0.05]"
        }`}
      >
        {/* Top shimmer bar */}
        {isActive && (
          <motion.div
            className={`h-[2px] bg-gradient-to-r ${agent.gradient}`}
            initial={{ scaleX: 0, originX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 3.5, ease: "easeInOut" }}
          />
        )}
        {isDone && (
          <div className="h-[2px] bg-gradient-to-r from-emerald-400 to-green-500" />
        )}
        {!isActive && !isDone && (
          <div className="h-[2px] bg-white/[0.03]" />
        )}

        <div className="p-5 space-y-4">
          {/* Icon + status */}
          <div className="flex items-start justify-between">
            <motion.div
              className={`w-12 h-12 rounded-xl bg-gradient-to-br ${agent.gradient} flex items-center justify-center shadow-lg`}
              animate={{
                scale: isActive ? [1, 1.08, 1] : 1,
                boxShadow: isActive
                  ? `0 8px 30px -4px ${agent.shadowColor}`
                  : isDone
                  ? `0 4px 15px -4px ${agent.shadowColor}`
                  : "0 4px 6px -1px rgba(0,0,0,0.1)",
              }}
              transition={{
                scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                boxShadow: { duration: 0.5 },
              }}
            >
              <agent.icon className="w-5.5 h-5.5 text-white" />
            </motion.div>

            {/* Status badge */}
            <AnimatePresence mode="wait">
              {isActive && (
                <motion.div
                  key="active"
                  initial={{ opacity: 0, scale: 0.8, y: -5 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.1]"
                >
                  <span className="relative flex h-2 w-2">
                    <span
                      className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                      style={{ backgroundColor: agent.glowColor }}
                    />
                    <span
                      className="relative inline-flex rounded-full h-2 w-2"
                      style={{ backgroundColor: agent.glowColor }}
                    />
                  </span>
                  <span className="text-[10px] font-semibold text-white/70">Active</span>
                </motion.div>
              )}
              {isDone && (
                <motion.div
                  key="done"
                  initial={{ opacity: 0, scale: 0.8, y: -5 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span className="text-[10px] font-semibold text-emerald-300">Done</span>
                </motion.div>
              )}
              {status === "idle" && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.05]"
                >
                  <div className="w-2 h-2 rounded-full bg-white/10" />
                  <span className="text-[10px] font-medium text-white/20">Idle</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Title + role */}
          <div>
            <h3 className={`text-[13px] font-bold transition-colors duration-300 ${
              isActive ? "text-white" : isDone ? "text-white/90" : "text-white/40"
            }`}>
              {agent.title}
            </h3>
            <p className={`text-[10px] font-medium tracking-wide uppercase transition-colors duration-300 ${
              isActive ? "text-white/40" : "text-white/15"
            }`}>
              {agent.role}
            </p>
          </div>

          {/* Animated progress bar */}
          <div className="h-[3px] rounded-full bg-white/[0.04] overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${isDone ? "bg-gradient-to-r from-emerald-400 to-green-500" : `bg-gradient-to-r ${agent.gradient}`}`}
              initial={{ width: "0%" }}
              animate={{
                width: isDone ? "100%" : isActive ? "75%" : "0%",
              }}
              transition={{
                duration: isActive ? 3.5 : 0.6,
                ease: isActive ? "easeInOut" : "easeOut",
              }}
            />
          </div>

          {/* Activity / task cycling */}
          <div className="h-9 flex items-center">
            <AnimatePresence mode="wait">
              {isActive && (
                <motion.div
                  key={`task-${taskIdx}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-center gap-1.5 text-[11px]"
                >
                  <Zap className="w-3 h-3 flex-shrink-0" style={{ color: agent.glowColor }} />
                  <span className="text-white/50 truncate">
                    {agent.tasks[taskIdx]}
                    <TypingDots />
                  </span>
                </motion.div>
              )}
              {isDone && (
                <motion.p
                  key="complete"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-[11px] text-emerald-400/50 flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  All tasks completed
                </motion.p>
              )}
              {status === "idle" && (
                <motion.p
                  key="waiting"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-[11px] text-white/10"
                >
                  Awaiting activation…
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ────────── Main Workflow Pipeline ────────── */
export function WorkflowPipeline() {
  const [currentAgent, setCurrentAgent] = useState(-1); // -1=idle, 0-3=running, 4=all done
  const [isRunning, setIsRunning] = useState(false);
  const [idea, setIdea] = useState("");
  const [result, setResult] = useState<WorkflowResponse | null>(null);
  const [error, setError] = useState("");

  const getStatus = useCallback(
    (i: number): NodeStatus => {
      if (i < currentAgent) return "done";
      if (i === currentAgent) return "running";
      return "idle";
    },
    [currentAgent]
  );

  const getLineStatus = useCallback(
    (i: number): "idle" | "active" | "done" => {
      if (i + 1 < currentAgent) return "done";
      if (i + 1 === currentAgent) return "active";
      if (i === currentAgent) return "active";
      return "idle";
    },
    [currentAgent]
  );

  function handleRun() {
    if (isRunning || !idea.trim()) return;
    setIsRunning(true);
    setCurrentAgent(0);
    setResult(null);
    setError("");

    // Animate agents while the real backend call runs
    const agentTimers = [0, 8000, 18000, 30000];
    const timeouts = agentTimers.map((delay, i) =>
      setTimeout(() => setCurrentAgent((prev) => Math.max(prev, i)), delay)
    );

    api.runWorkflow(idea)
      .then((res) => {
        timeouts.forEach(clearTimeout);
        setCurrentAgent(4);
        setResult(res);
      })
      .catch((err: unknown) => {
        timeouts.forEach(clearTimeout);
        setCurrentAgent(-1);
        setError(err instanceof Error ? err.message : "Pipeline failed");
      })
      .finally(() => setIsRunning(false));
  }

  function handleReset() {
    setIsRunning(false);
    setCurrentAgent(-1);
    setResult(null);
    setError("");
  }

  return (
    <div className="space-y-10">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-1"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <h2 className="text-xl font-bold tracking-tight">
              AI Agent <span className="gradient-text">Pipeline</span>
            </h2>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-[13px] text-muted-foreground/40 ml-11"
          >
            Watch the agents process your project sequentially
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-2"
        >
          {currentAgent === 4 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="border-white/[0.08] hover:bg-white/[0.04] gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </Button>
          )}
          <Button
            variant="gradient"
            size="sm"
            onClick={handleRun}
            disabled={isRunning || !idea.trim()}
            className="gap-2"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Running…
              </>
            ) : currentAgent === 4 ? (
              <>
                <Play className="w-3.5 h-3.5" />
                Run Again
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Run Pipeline
              </>
            )}
          </Button>
        </motion.div>
      </div>

      {/* Idea input */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="relative max-w-2xl mx-auto"
      >
        <div className="absolute -inset-[1px] rounded-xl bg-gradient-to-r from-purple-500/15 via-pink-500/15 to-cyan-500/15 blur-[1px]" />
        <div className="relative rounded-xl bg-[#0a0a12]/95 backdrop-blur-2xl border border-white/[0.08] p-4">
          <textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Describe your project idea… e.g. Build a task management app with real-time collaboration"
            rows={3}
            disabled={isRunning}
            className="w-full rounded-lg bg-white/[0.03] border border-white/[0.06] text-sm placeholder:text-muted-foreground/25 px-4 py-3 focus:outline-none focus:border-purple-500/30 focus:ring-1 focus:ring-purple-500/20 transition-all duration-300 resize-none disabled:opacity-50"
          />
          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-red-400 mt-2"
            >
              {error}
            </motion.p>
          )}
        </div>
      </motion.div>

      {/* Pipeline visualization */}
      <div className="relative">
        {/* Ambient background glow */}
        <div className="absolute inset-0 -m-10 pointer-events-none">
          {agentNodes.map((agent, i) => (
            <motion.div
              key={agent.id}
              className="absolute rounded-full"
              style={{
                left: `${i * 25 + 5}%`,
                top: "30%",
                width: 180,
                height: 180,
                background: `radial-gradient(circle, ${agent.shadowColor} 0%, transparent 70%)`,
              }}
              animate={{
                opacity: getStatus(i) === "running" ? 0.5 : getStatus(i) === "done" ? 0.15 : 0,
              }}
              transition={{ duration: 0.8 }}
            />
          ))}
        </div>

        {/* Nodes + connectors row */}
        <div className="relative flex items-center justify-center">
          {agentNodes.map((agent, i) => (
            <div key={agent.id} className="flex items-center">
              <GlowNode agent={agent} status={getStatus(i)} index={i} />
              {i < agentNodes.length - 1 && (
                <ConnectorLine
                  status={getLineStatus(i)}
                  fromColor={agent.glowColor}
                  toColor={agentNodes[i + 1].glowColor}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom status bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="flex items-center justify-center gap-6"
      >
        {agentNodes.map((agent, i) => (
          <div key={agent.id} className="flex items-center gap-2">
            <motion.div
              className="w-2 h-2 rounded-full"
              animate={{
                backgroundColor:
                  getStatus(i) === "running"
                    ? agent.glowColor
                    : getStatus(i) === "done"
                    ? "rgba(52, 211, 153, 0.8)"
                    : "rgba(255,255,255,0.08)",
                boxShadow:
                  getStatus(i) === "running"
                    ? `0 0 8px ${agent.glowColor}`
                    : "none",
              }}
              transition={{ duration: 0.3 }}
            />
            <span
              className={`text-[10px] font-medium transition-colors duration-300 ${
                getStatus(i) === "running"
                  ? "text-white/60"
                  : getStatus(i) === "done"
                  ? "text-emerald-400/50"
                  : "text-white/15"
              }`}
            >
              {agent.title}
            </span>
          </div>
        ))}
      </motion.div>

      {/* Completion banner */}
      <AnimatePresence>
        {currentAgent === 4 && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
            className="relative"
          >
            <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-emerald-500/30 via-cyan-500/20 to-purple-500/30 blur-[1px]" />
            <div className="relative rounded-2xl bg-[#0a0a12]/95 backdrop-blur-2xl border border-emerald-500/20 p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <motion.div
                  className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </motion.div>
                <div>
                  <p className="text-sm font-semibold text-white">Pipeline Complete</p>
                  <p className="text-[11px] text-muted-foreground/40">
                    {result
                      ? `Finished in ${result.metadata.elapsed_seconds.toFixed(1)}s · ${result.metadata.completed_steps}/${result.metadata.total_steps} steps`
                      : "All 4 agents finished processing successfully"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {agentNodes.map((a) => (
                  <motion.div
                    key={a.id}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.1 * agentNodes.indexOf(a) + 0.3, type: "spring" }}
                    className={`w-7 h-7 rounded-lg bg-gradient-to-br ${a.gradient} flex items-center justify-center opacity-60`}
                  >
                    <a.icon className="w-3.5 h-3.5 text-white" />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results viewer with tabs */}
      <AnimatePresence>
        {currentAgent === 4 && result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <ResultsViewer
              requirements={result.requirements}
              architecture={result.architecture}
              code={result.code}
              testCases={result.test_cases}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
