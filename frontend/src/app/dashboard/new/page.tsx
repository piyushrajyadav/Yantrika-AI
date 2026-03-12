"use client";

import { useState, FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { Lightbulb, Rocket, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AgentPipeline } from "@/components/agent-pipeline";
import { ResultsViewer } from "@/components/results-viewer";
import { api, WorkflowResponse } from "@/lib/api";

interface ProjectResult {
  requirements: string;
  architecture: string;
  code: string;
  test_cases: string;
  metadata?: WorkflowResponse["metadata"];
}

export default function NewProjectPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentAgent, setCurrentAgent] = useState(-1);
  const [result, setResult] = useState<ProjectResult | null>(null);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    setResult(null);

    // Animate agents while the real backend call runs
    setCurrentAgent(0);
    const agentTimers = [0, 8000, 18000, 30000];
    const timeouts = agentTimers.map((delay, i) =>
      setTimeout(() => setCurrentAgent((prev) => Math.max(prev, i)), delay)
    );

    try {
      const res = await api.runWorkflow(idea);
      timeouts.forEach(clearTimeout);
      setCurrentAgent(4);
      setResult({
        requirements: res.requirements,
        architecture: res.architecture,
        code: res.code,
        test_cases: res.test_cases,
        metadata: res.metadata,
      });
    } catch (err: unknown) {
      timeouts.forEach(clearTimeout);
      setCurrentAgent(-1);
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Sparkles className="w-7 h-7 text-purple-400" />
          New Project
        </h1>
        <p className="text-muted-foreground mt-1">
          Describe your idea and let the AI team build it.
        </p>
      </motion.div>

      <AnimatePresence mode="wait">
        {!result ? (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            <Card className="glass-strong">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-400" />
                  Project Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-5">
                  {error && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 text-sm text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="name">Project Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g., TaskFlow Pro"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="idea">Describe Your Idea</Label>
                    <Textarea
                      id="idea"
                      placeholder="e.g., A project management tool with Kanban boards, real-time collaboration, and AI-powered task prioritization..."
                      value={idea}
                      onChange={(e) => setIdea(e.target.value)}
                      required
                      className="min-h-[160px]"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="gradient"
                    size="lg"
                    className="w-full"
                    disabled={loading}
                  >
                    {loading ? (
                      <>Generating...</>
                    ) : (
                      <>
                        <Rocket className="w-4 h-4 mr-2" />
                        Generate Project
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Pipeline progress */}
            {currentAgent >= 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="glass-strong">
                  <CardHeader>
                    <CardTitle className="text-base">
                      AI Agent Pipeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <AgentPipeline currentAgent={currentAgent} />
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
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
