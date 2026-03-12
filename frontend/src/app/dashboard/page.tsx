"use client";

import { useState, useEffect, FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2,
  FileText,
  Layers,
  Loader2,
  Rocket,
  Sparkles,
  TestTube2,
  CheckCircle2,
  Circle,
  Zap,
  ArrowRight,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, WorkflowResponse } from "@/lib/api";
import { saveProject } from "@/lib/projects-store";
import { ResultsViewer } from "@/components/results-viewer";

/* ─────── Agent card data ─────── */
type AgentStatus = "idle" | "running" | "done";

interface AgentCard {
  id: string;
  title: string;
  role: string;
  icon: React.ElementType;
  gradient: string;
  glow: string;
  tasks: string[];
}

const agents: AgentCard[] = [
  {
    id: "pm",
    title: "Product Manager",
    role: "Requirement Analyst",
    icon: FileText,
    gradient: "from-violet-500 to-purple-600",
    glow: "shadow-violet-500/20",
    tasks: ["Analyzing requirements", "Defining user stories", "Prioritizing features"],
  },
  {
    id: "arch",
    title: "Architect",
    role: "System Designer",
    icon: Layers,
    gradient: "from-pink-500 to-rose-600",
    glow: "shadow-pink-500/20",
    tasks: ["Designing system architecture", "Defining tech stack", "Creating API schemas"],
  },
  {
    id: "dev",
    title: "Developer",
    role: "Code Engineer",
    icon: Code2,
    gradient: "from-cyan-500 to-blue-600",
    glow: "shadow-cyan-500/20",
    tasks: ["Writing modules", "Implementing logic", "Building components"],
  },
  {
    id: "qa",
    title: "Tester",
    role: "Quality Analyst",
    icon: TestTube2,
    gradient: "from-emerald-500 to-green-600",
    glow: "shadow-emerald-500/20",
    tasks: ["Creating test cases", "Running test suites", "Validating coverage"],
  },
];

/* ─────── Typing cursor animation ─────── */
function TypingDots() {
  return (
    <span className="inline-flex gap-[3px] ml-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-1 h-1 rounded-full bg-current"
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </span>
  );
}

/* ─────── Single agent card component ─────── */
function AgentCardComponent({
  agent,
  status,
  index,
}: {
  agent: AgentCard;
  status: AgentStatus;
  index: number;
}) {
  const [taskIndex, setTaskIndex] = useState(0);

  useEffect(() => {
    if (status !== "running") return;
    const interval = setInterval(() => {
      setTaskIndex((prev) => (prev + 1) % agent.tasks.length);
    }, 1800);
    return () => clearInterval(interval);
  }, [status, agent.tasks.length]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.1 + 0.3, duration: 0.5, type: "spring", stiffness: 120 }}
      className="relative group"
    >
      {/* Gradient border glow */}
      <div
        className={`absolute -inset-[1px] rounded-2xl bg-gradient-to-br ${agent.gradient} opacity-0 transition-opacity duration-500 blur-[1px] ${
          status === "running" ? "opacity-60 animate-pulse-glow" : status === "done" ? "opacity-30" : "group-hover:opacity-20"
        }`}
      />

      {/* Card body */}
      <div
        className={`relative rounded-2xl bg-[#0c0c14]/90 backdrop-blur-2xl border transition-all duration-500 p-5 ${
          status === "running"
            ? `border-white/[0.12] shadow-2xl ${agent.glow}`
            : status === "done"
            ? "border-emerald-500/20 shadow-lg shadow-emerald-500/5"
            : "border-white/[0.06] hover:border-white/[0.1]"
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl bg-gradient-to-br ${agent.gradient} flex items-center justify-center shadow-lg ${agent.glow} transition-transform duration-500 ${
                status === "running" ? "scale-110" : ""
              }`}
            >
              <agent.icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">{agent.title}</h3>
              <p className="text-[11px] text-muted-foreground/50">{agent.role}</p>
            </div>
          </div>

          {/* Status indicator */}
          <div className="flex items-center">
            {status === "running" && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/20"
              >
                <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
                <span className="text-[10px] font-medium text-purple-300">Active</span>
              </motion.div>
            )}
            {status === "done" && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-medium text-emerald-300">Done</span>
              </motion.div>
            )}
            {status === "idle" && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.03] border border-white/[0.06]">
                <Circle className="w-3 h-3 text-muted-foreground/30" />
                <span className="text-[10px] font-medium text-muted-foreground/30">Idle</span>
              </div>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-[2px] rounded-full bg-white/[0.06] mb-3 overflow-hidden">
          <motion.div
            className={`h-full rounded-full bg-gradient-to-r ${agent.gradient}`}
            initial={{ width: "0%" }}
            animate={{
              width: status === "done" ? "100%" : status === "running" ? "65%" : "0%",
            }}
            transition={{ duration: status === "running" ? 2 : 0.8, ease: "easeInOut" }}
          />
        </div>

        {/* Activity text */}
        <div className="h-5 flex items-center">
          <AnimatePresence mode="wait">
            {status === "running" && (
              <motion.p
                key={taskIndex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="text-[11px] text-muted-foreground/60 flex items-center"
              >
                <Zap className="w-3 h-3 mr-1 text-purple-400" />
                {agent.tasks[taskIndex]}
                <TypingDots />
              </motion.p>
            )}
            {status === "done" && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-[11px] text-emerald-400/60"
              >
                All tasks completed successfully
              </motion.p>
            )}
            {status === "idle" && (
              <p className="text-[11px] text-muted-foreground/25">Waiting for activation</p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

/* ─────── Main Dashboard Page ─────── */
export default function DashboardPage() {
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentAgent, setCurrentAgent] = useState(-1); // -1 idle, 0-3 running, 4 all done
  const [error, setError] = useState("");
  const [result, setResult] = useState<WorkflowResponse | null>(null);

  function getAgentStatus(agentIndex: number): AgentStatus {
    if (agentIndex < currentAgent) return "done";
    if (agentIndex === currentAgent) return "running";
    return "idle";
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (!idea.trim()) return;
    setError("");
    setLoading(true);
    setCurrentAgent(0);
    setResult(null);

    // Animate agents while the real backend call runs
    const agentTimers = [0, 8000, 18000, 30000];
    const timeouts = agentTimers.map((delay, i) =>
      setTimeout(() => setCurrentAgent((prev) => Math.max(prev, i)), delay)
    );

    try {
      const res = await api.runWorkflow(idea);
      timeouts.forEach(clearTimeout);
      setCurrentAgent(4);
      setResult(res);
      // Persist to localStorage
      saveProject({
        idea,
        elapsedSeconds: res.metadata.elapsed_seconds,
        completedSteps: res.metadata.completed_steps,
        usedFallback: res.metadata.used_fallback,
        requirements: res.requirements,
        architecture: res.architecture,
        code: res.code,
        testCases: res.test_cases,
      });
    } catch (err: unknown) {
      timeouts.forEach(clearTimeout);
      setCurrentAgent(-1);
      setError(err instanceof Error ? err.message : "Generation failed. Check your API key in Settings.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      {/* ─── Hero Input Section ─── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative"
      >
        {/* Background orb */}
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-purple-500/[0.04] rounded-full blur-[100px] pointer-events-none" />

        <div className="relative space-y-6">
          <div className="text-center space-y-2">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/[0.08] border border-purple-500/20 text-[11px] font-medium text-purple-300 mb-3"
            >
              <Sparkles className="w-3 h-3" />
              AI-Powered Development
            </motion.div>
            <h1 className="text-3xl font-bold tracking-tight">
              What would you like to{" "}
              <span className="gradient-text">build today?</span>
            </h1>
            <p className="text-sm text-muted-foreground/50 max-w-lg mx-auto">
              Describe your project idea and our AI agents will generate requirements,
              architecture, code, and tests automatically.
            </p>
          </div>

          {/* Input Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="relative max-w-2xl mx-auto"
          >
            {/* Glow border */}
            <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-cyan-500/20 opacity-60 blur-[1px]" />

            <div className="relative rounded-2xl bg-[#0c0c14]/95 backdrop-blur-2xl border border-white/[0.08] p-6 space-y-4">
              <form onSubmit={handleGenerate} className="space-y-4">
                <div className="relative">
                  <textarea
                    value={idea}
                    onChange={(e) => setIdea(e.target.value)}
                    placeholder="e.g. Build a real-time collaborative task management app with team chat and project timelines..."
                    rows={4}
                    disabled={loading}
                    className="w-full rounded-xl bg-white/[0.03] border border-white/[0.06] text-sm placeholder:text-muted-foreground/25 px-4 py-3 focus:outline-none focus:border-purple-500/30 focus:bg-white/[0.05] focus:ring-1 focus:ring-purple-500/20 transition-all duration-300 resize-none disabled:opacity-50"
                  />
                  <div className="absolute bottom-3 right-3 text-[10px] text-muted-foreground/20">
                    {idea.length}/500
                  </div>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="bg-red-500/[0.08] border border-red-500/20 rounded-xl px-4 py-3 text-[13px] text-red-400"
                  >
                    {error}
                  </motion.div>
                )}

                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-muted-foreground/30">
                    Powered by AI multi-agent pipeline
                  </p>
                  <Button
                    type="submit"
                    disabled={loading || !idea.trim()}
                    variant="gradient"
                    size="lg"
                    className="group relative overflow-hidden"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4 mr-2" />
                        Generate with AI
                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-0.5 transition-transform" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* ─── Agent Cards Grid ─── */}
      <div className="space-y-5">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex items-center gap-3"
        >
          <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
          <span className="text-[11px] font-medium text-muted-foreground/30 uppercase tracking-widest">
            AI Agent Team
          </span>
          <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {agents.map((agent, i) => (
            <AgentCardComponent
              key={agent.id}
              agent={agent}
              status={getAgentStatus(i)}
              index={i}
            />
          ))}
        </div>
      </div>

      {/* ─── Results Tabs ─── */}
      <AnimatePresence>
        {currentAgent === 4 && result && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5, type: "spring" }}
            className="space-y-6"
          >
            {/* Completion Banner */}
            <div className="relative">
              <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-r from-emerald-500/30 via-cyan-500/20 to-purple-500/30 blur-[1px]" />
              <div className="relative rounded-2xl bg-[#0c0c14]/95 backdrop-blur-2xl border border-emerald-500/20 p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <Rocket className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white">Generation Complete!</h3>
                    <p className="text-[13px] text-muted-foreground/50">
                      Finished in {result.metadata.elapsed_seconds.toFixed(1)}s
                      {result.metadata.used_fallback ? " (fallback)" : ""}
                      {" · "}{result.metadata.completed_steps}/{result.metadata.total_steps} steps
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="border-white/[0.08] hover:bg-white/[0.04] text-white/70"
                  onClick={() => {
                    setResult(null);
                    setCurrentAgent(-1);
                    setIdea("");
                  }}
                >
                  New Project
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>

            {/* Results Viewer with tabs */}
            <ResultsViewer
              requirements={result.requirements}
              architecture={result.architecture}
              code={result.code}
              testCases={result.test_cases}
              idea={idea}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
