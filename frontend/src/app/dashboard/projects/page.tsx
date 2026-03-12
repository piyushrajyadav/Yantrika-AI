"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FolderPlus,
  Layers,
  Trash2,
  ChevronRight,
  Calendar,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getProjects, deleteProject, SavedProject } from "@/lib/projects-store";
import { ResultsViewer } from "@/components/results-viewer";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [selected, setSelected] = useState<SavedProject | null>(null);

  useEffect(() => {
    setProjects(getProjects());
  }, []);

  function handleDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    deleteProject(id);
    setProjects(getProjects());
    if (selected?.id === id) setSelected(null);
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Layers className="w-7 h-7 text-cyan-400" />
            My Projects
          </h1>
          <p className="text-muted-foreground mt-1">
            {projects.length} saved project{projects.length !== 1 ? "s" : ""} · stored locally in your browser.
          </p>
        </div>
        <Link href="/dashboard">
          <Button variant="gradient">
            <FolderPlus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </Link>
      </motion.div>

      {projects.length === 0 ? (
        <Card className="glass-strong">
          <CardContent className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
              <Layers className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No projects yet</h3>
            <p className="text-muted-foreground text-sm mb-6">
              Generate a project from the dashboard to save it here automatically.
            </p>
            <Link href="/dashboard">
              <Button variant="gradient">Go to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="flex gap-6">
          {/* ── Project list ── */}
          <div className="w-80 shrink-0 space-y-2">
            {projects.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <button
                  onClick={() => setSelected(project)}
                  className={`w-full text-left rounded-xl border p-4 transition-all duration-200 group relative ${
                    selected?.id === project.id
                      ? "bg-purple-500/10 border-purple-500/30"
                      : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.1]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500/30 to-cyan-500/30 flex items-center justify-center shrink-0">
                        <Layers className="w-3.5 h-3.5 text-purple-300" />
                      </div>
                      <p className="text-sm font-medium text-white truncate">{project.idea.slice(0, 50)}{project.idea.length > 50 ? "…" : ""}</p>
                    </div>
                    <button
                      onClick={(e) => handleDelete(project.id, e)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-red-500/20 text-red-400/60 hover:text-red-400 shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-[11px] text-white/30">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-2.5 h-2.5" />
                      {new Date(project.createdAt).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1">
                      <Zap className="w-2.5 h-2.5" />
                      {project.elapsedSeconds.toFixed(1)}s
                    </span>
                    <span className="flex items-center gap-1 text-emerald-400/50">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      {project.completedSteps}/4
                    </span>
                  </div>
                  {selected?.id === project.id && (
                    <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                  )}
                </button>
              </motion.div>
            ))}
          </div>

          {/* ── Project detail ── */}
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              {selected ? (
                <motion.div
                  key={selected.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                    <p className="text-sm font-medium text-white">{selected.idea}</p>
                    <p className="text-[11px] text-white/30 mt-1">
                      Generated {new Date(selected.createdAt).toLocaleString()} · {selected.elapsedSeconds.toFixed(1)}s · {selected.completedSteps}/4 steps
                    </p>
                  </div>
                  <ResultsViewer
                    requirements={selected.requirements}
                    architecture={selected.architecture}
                    code={selected.code}
                    testCases={selected.testCases}
                    idea={selected.idea}
                  />
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center h-64 text-white/20"
                >
                  <ChevronRight className="w-8 h-8 mb-2" />
                  <p className="text-sm">Select a project to view details</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
