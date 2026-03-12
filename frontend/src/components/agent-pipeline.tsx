"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Circle, Code2, FileText, Layers, Loader2, TestTube2 } from "lucide-react";

type AgentStatus = "idle" | "running" | "done";

interface AgentStep {
  id: string;
  label: string;
  icon: React.ElementType;
  color: string;
  status: AgentStatus;
}

interface Props {
  currentAgent: number; // -1 = idle, 0-3 = running, 4 = all done
}

const agentSteps: Omit<AgentStep, "status">[] = [
  { id: "pm", label: "Product Manager", icon: FileText, color: "from-purple-500 to-violet-600" },
  { id: "arch", label: "System Architect", icon: Layers, color: "from-pink-500 to-rose-600" },
  { id: "dev", label: "Developer", icon: Code2, color: "from-cyan-500 to-blue-600" },
  { id: "qa", label: "QA Tester", icon: TestTube2, color: "from-emerald-500 to-green-600" },
];

export function AgentPipeline({ currentAgent }: Props) {
  const steps: AgentStep[] = agentSteps.map((s, i) => ({
    ...s,
    status: i < currentAgent ? "done" : i === currentAgent ? "running" : "idle",
  }));

  return (
    <div className="flex items-center justify-between gap-2">
      {steps.map((step, i) => (
        <div key={step.id} className="flex items-center flex-1">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1, duration: 0.4 }}
            className={`flex items-center gap-3 glass rounded-xl px-4 py-3 flex-1 transition-all duration-500 ${
              step.status === "running"
                ? "border-primary/40 bg-primary/10 shadow-lg shadow-primary/10"
                : step.status === "done"
                ? "border-green-500/30 bg-green-500/5"
                : "opacity-50"
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg bg-gradient-to-br ${step.color} flex items-center justify-center shrink-0 ${
                step.status === "running" ? "animate-pulse" : ""
              }`}
            >
              <step.icon className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{step.label}</p>
              <p className="text-xs text-muted-foreground">
                {step.status === "running" && (
                  <span className="flex items-center gap-1 text-primary">
                    <Loader2 className="w-3 h-3 animate-spin" /> Working...
                  </span>
                )}
                {step.status === "done" && (
                  <span className="flex items-center gap-1 text-green-400">
                    <CheckCircle2 className="w-3 h-3" /> Complete
                  </span>
                )}
                {step.status === "idle" && (
                  <span className="flex items-center gap-1">
                    <Circle className="w-3 h-3" /> Waiting
                  </span>
                )}
              </p>
            </div>
          </motion.div>

          {i < steps.length - 1 && (
            <div className="w-6 flex items-center justify-center shrink-0">
              <div
                className={`h-[2px] w-full rounded transition-colors duration-500 ${
                  steps[i + 1].status !== "idle"
                    ? "bg-gradient-to-r from-green-500/50 to-primary/50"
                    : "bg-white/10"
                }`}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
