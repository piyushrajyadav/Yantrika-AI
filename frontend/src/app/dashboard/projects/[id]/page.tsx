"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ResultsViewer } from "@/components/results-viewer";
import { api, ProjectResponse } from "@/lib/api";

const statusConfig: Record<string, { icon: React.ElementType; color: string; bg: string; label: string }> = {
  completed: { icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", label: "Completed" },
  processing: { icon: Loader2, color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20", label: "Processing" },
  failed: { icon: XCircle, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20", label: "Failed" },
};

export default function ProjectDetailPage() {
  const params = useParams();
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (params.id) {
      api
        .getProject(params.id as string)
        .then(setProject)
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
        <p className="text-sm text-muted-foreground/50">Loading project…</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="max-w-6xl mx-auto text-center py-20">
        <XCircle className="w-10 h-10 text-red-400/40 mx-auto mb-3" />
        <p className="text-red-400 mb-4">{error || "Project not found"}</p>
        <Link href="/dashboard/projects">
          <Button variant="outline">Back to Projects</Button>
        </Link>
      </div>
    );
  }

  const status = statusConfig[project.status] || statusConfig.processing;
  const StatusIcon = status.icon;
  const isProcessing = project.status === "processing";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Link href="/dashboard/projects">
          <Button variant="ghost" size="sm" className="mb-4 gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Projects
          </Button>
        </Link>

        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">{project.name}</h1>
            <p className="text-muted-foreground mt-1 max-w-2xl">{project.idea}</p>
          </div>

          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium ${status.bg}`}>
            <StatusIcon className={`w-3.5 h-3.5 ${status.color} ${isProcessing ? "animate-spin" : ""}`} />
            <span className={status.color}>{status.label}</span>
          </div>
        </div>
      </motion.div>

      <ResultsViewer
        requirements={project.requirements || ""}
        architecture={project.architecture || ""}
        code={project.code || ""}
        testCases={project.test_cases || ""}
        loading={isProcessing}
        activeStep={isProcessing ? 0 : 4}
      />
    </div>
  );
}
