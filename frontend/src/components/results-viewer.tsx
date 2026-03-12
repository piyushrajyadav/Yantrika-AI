"use client";

import { useState, useCallback, useMemo, ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  Check,
  ChevronDown,
  ClipboardCopy,
  Code2,
  FileText,
  Layers,
  Loader2,
  Sparkles,
  TestTube2,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CodeEditor } from "@/components/code-editor";
import { ArchitectureDiagram } from "@/components/architecture-diagram";

/* ═══════════════════════════════════════════════════════════════
   Types
   ═══════════════════════════════════════════════════════════════ */

interface ResultsViewerProps {
  requirements: string;
  architecture: string;
  code: string;
  testCases: string;
  idea?: string;
  loading?: boolean;
  /** Index of the currently active agent (0-3), -1 = idle, 4 = all done */
  activeStep?: number;
}

interface TabDef {
  value: string;
  label: string;
  icon: React.ElementType;
  gradient: string;
  glow: string;
  stepIndex: number;
}

/* ═══════════════════════════════════════════════════════════════
   Copy-to-clipboard button
   ═══════════════════════════════════════════════════════════════ */

function CopyButton({ text, className = "" }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [text]);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      className={`gap-1.5 h-7 px-2 text-[11px] font-medium rounded-md transition-all ${
        copied
          ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
          : "text-muted-foreground/60 hover:text-muted-foreground hover:bg-white/5"
      } ${className}`}
    >
      <AnimatePresence mode="wait">
        {copied ? (
          <motion.span
            key="check"
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }}
            className="flex items-center gap-1"
          >
            <Check className="w-3 h-3" />
            Copied!
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="flex items-center gap-1"
          >
            <ClipboardCopy className="w-3 h-3" />
            Copy
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Collapsible Section
   ═══════════════════════════════════════════════════════════════ */

function CollapsibleSection({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-white/[0.06] rounded-xl overflow-hidden transition-colors hover:border-white/[0.1]">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-3 text-left text-sm font-medium text-white/90 bg-white/[0.02] hover:bg-white/[0.04] transition-colors"
      >
        <motion.div
          animate={{ rotate: open ? 0 : -90 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-4 h-4 text-muted-foreground/60" />
        </motion.div>
        {title}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Syntax-highlighted code block (lightweight, no extra deps)
   ═══════════════════════════════════════════════════════════════ */

/** Keyword sets per language for simple token highlighting */
const LANG_KEYWORDS: Record<string, RegExp> = {
  python:
    /\b(def|class|import|from|return|if|elif|else|for|while|try|except|finally|with|as|raise|yield|async|await|lambda|pass|break|continue|not|and|or|is|in|True|False|None|self)\b/g,
  javascript:
    /\b(const|let|var|function|return|if|else|for|while|switch|case|break|continue|class|extends|import|export|from|default|async|await|try|catch|finally|throw|new|this|typeof|null|undefined|true|false)\b/g,
  typescript:
    /\b(const|let|var|function|return|if|else|for|while|switch|case|break|continue|class|extends|implements|interface|type|import|export|from|default|async|await|try|catch|finally|throw|new|this|typeof|null|undefined|true|false|string|number|boolean|void|any|never|enum)\b/g,
  jsx: /\b(const|let|var|function|return|if|else|for|while|class|extends|import|export|from|default|async|await|try|catch|throw|new|this|typeof|null|undefined|true|false)\b/g,
  tsx: /\b(const|let|var|function|return|if|else|for|while|class|extends|implements|interface|type|import|export|from|default|async|await|try|catch|throw|new|this|typeof|null|undefined|true|false|string|number|boolean|void|any|never|enum)\b/g,
  sql: /\b(SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|TABLE|DROP|ALTER|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AS|AND|OR|NOT|NULL|PRIMARY|KEY|FOREIGN|INDEX|INTO|VALUES|SET|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|DISTINCT|COUNT|SUM|AVG|MAX|MIN|LIKE|IN|BETWEEN|EXISTS|UNION|ALL|CASE|WHEN|THEN|ELSE|END|IS)\b/gi,
  bash: /\b(if|then|else|elif|fi|for|do|done|while|until|case|esac|function|return|echo|exit|export|source|cd|ls|rm|cp|mv|mkdir|chmod|chown|grep|sed|awk|cat|curl|wget)\b/g,
  json: /("(?:[^"\\]|\\.)*")(?=\s*:)/g,
};

function highlightCode(code: string, lang: string): ReactNode[] {
  const normalizedLang = lang.toLowerCase().replace(/\s/g, "");
  const keywordRegex = LANG_KEYWORDS[normalizedLang] || LANG_KEYWORDS.javascript;

  return code.split("\n").map((line, lineIdx) => {
    const parts: ReactNode[] = [];
    let lastIndex = 0;
    const regex = new RegExp(keywordRegex.source, keywordRegex.flags);
    let match: RegExpExecArray | null;

    // Highlight strings first
    const stringRegex = /(["'`])(?:(?=(\\?))\2.)*?\1/g;
    const commentRegex = /(\/\/.*$|#.*$|\/\*[\s\S]*?\*\/)/gm;

    // Simple approach: highlight keywords inline
    const processed = line.replace(
      commentRegex,
      '<comment>$1</comment>'
    );

    // For simplicity, use a token-based approach
    let remaining = line;
    let partIdx = 0;

    // Match comments
    const commentMatch = line.match(/^(\s*)(\/\/.*|#.*)$/);
    if (commentMatch) {
      parts.push(
        <span key={`${lineIdx}-ws`}>{commentMatch[1]}</span>,
        <span key={`${lineIdx}-c`} className="text-white/25 italic">
          {commentMatch[2]}
        </span>
      );
      return (
        <span key={lineIdx}>
          {parts}
          {"\n"}
        </span>
      );
    }

    // Tokenize: split on boundaries
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(
          <span key={`${lineIdx}-${partIdx++}`}>
            {highlightStrings(line.slice(lastIndex, match.index))}
          </span>
        );
      }
      parts.push(
        <span key={`${lineIdx}-${partIdx++}`} className="text-purple-400 font-medium">
          {match[0]}
        </span>
      );
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < line.length) {
      parts.push(
        <span key={`${lineIdx}-${partIdx++}`}>
          {highlightStrings(line.slice(lastIndex))}
        </span>
      );
    }

    if (parts.length === 0) {
      parts.push(<span key={`${lineIdx}-empty`}>{line}</span>);
    }

    return (
      <span key={lineIdx}>
        {parts}
        {"\n"}
      </span>
    );
  });
}

function highlightStrings(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(["'`])(?:(?=(\\?))\2.)*?\1/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <span key={`s-${idx++}`}>
          {highlightNumbers(text.slice(lastIndex, match.index))}
        </span>
      );
    }
    parts.push(
      <span key={`s-${idx++}`} className="text-emerald-400">
        {match[0]}
      </span>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(
      <span key={`s-${idx++}`}>{highlightNumbers(text.slice(lastIndex))}</span>
    );
  }

  return parts.length > 0 ? parts : [<span key="raw">{text}</span>];
}

function highlightNumbers(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /\b(\d+\.?\d*)\b/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={`n-${idx++}`}>{text.slice(lastIndex, match.index)}</span>);
    }
    parts.push(
      <span key={`n-${idx++}`} className="text-amber-400">
        {match[0]}
      </span>
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(<span key={`n-${idx++}`}>{text.slice(lastIndex)}</span>);
  }

  return parts.length > 0 ? parts : [<span key="raw">{text}</span>];
}

/* ═══════════════════════════════════════════════════════════════
   Code Block with header, language tag, and copy button
   ═══════════════════════════════════════════════════════════════ */

function CodeBlock({ code, language }: { code: string; language: string }) {
  const highlighted = useMemo(() => highlightCode(code, language), [code, language]);

  return (
    <div className="group relative rounded-xl border border-white/[0.06] bg-[#0a0a12] overflow-hidden my-3 transition-colors hover:border-white/[0.1]">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06] bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
            <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
            <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
          </div>
          {language && (
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/40 ml-2">
              {language}
            </span>
          )}
        </div>
        <CopyButton text={code} />
      </div>

      {/* Code content */}
      <div className="overflow-x-auto">
        <pre className="p-4 text-[13px] leading-6 font-mono text-white/80">
          <code>{highlighted}</code>
        </pre>
      </div>

      {/* Fade gradient at bottom for long blocks */}
      <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-[#0a0a12] to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Enhanced Markdown renderer with syntax highlighting
   ═══════════════════════════════════════════════════════════════ */

function EnhancedMarkdown({ content }: { content: string }) {
  // Split content by markdown sections (## headings) for collapsible sections
  const sections = useMemo(() => {
    const parts: { title: string; content: string }[] = [];
    const lines = content.split("\n");
    let currentTitle = "";
    let currentContent: string[] = [];

    for (const line of lines) {
      const headingMatch = line.match(/^#{1,3}\s+(.+)/);
      if (headingMatch) {
        if (currentTitle || currentContent.length > 0) {
          parts.push({ title: currentTitle, content: currentContent.join("\n") });
        }
        currentTitle = headingMatch[1].replace(/\*\*/g, "");
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    }

    if (currentTitle || currentContent.length > 0) {
      parts.push({ title: currentTitle, content: currentContent.join("\n") });
    }

    return parts;
  }, [content]);

  // If < 2 sections, render flat
  if (sections.length < 2) {
    return <MarkdownBlock content={content} />;
  }

  return (
    <div className="space-y-3">
      {sections.map((section, idx) => {
        if (!section.title && !section.content.trim()) return null;
        if (!section.title) {
          return <MarkdownBlock key={idx} content={section.content} />;
        }
        return (
          <CollapsibleSection key={idx} title={section.title} defaultOpen={idx < 3}>
            <MarkdownBlock content={section.content} />
          </CollapsibleSection>
        );
      })}
    </div>
  );
}

/** Renders markdown with code blocks extracted and syntax-highlighted */
function MarkdownBlock({ content }: { content: string }) {
  // Extract fenced code blocks and render them with our custom CodeBlock
  const parts = useMemo(() => {
    const result: { type: "markdown" | "code"; text: string; lang: string }[] = [];
    const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        result.push({
          type: "markdown",
          text: content.slice(lastIndex, match.index),
          lang: "",
        });
      }
      result.push({
        type: "code",
        text: match[2].trim(),
        lang: match[1] || "text",
      });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
      result.push({ type: "markdown", text: content.slice(lastIndex), lang: "" });
    }

    return result;
  }, [content]);

  return (
    <div className="space-y-2">
      {parts.map((part, idx) =>
        part.type === "code" ? (
          <CodeBlock key={idx} code={part.text} language={part.lang} />
        ) : (
          <div
            key={idx}
            className="prose prose-invert prose-sm max-w-none
              [&_h1]:text-xl [&_h1]:font-bold [&_h1]:gradient-text [&_h1]:mt-4 [&_h1]:mb-2
              [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-white [&_h2]:mt-3 [&_h2]:mb-2
              [&_h3]:text-base [&_h3]:font-medium [&_h3]:text-white/90 [&_h3]:mt-2 [&_h3]:mb-1
              [&_p]:text-white/70 [&_p]:leading-relaxed
              [&_strong]:text-white
              [&_a]:text-primary [&_a]:no-underline [&_a]:hover:underline
              [&_ul]:space-y-1 [&_ol]:space-y-1
              [&_li]:text-white/70
              [&_li_marker]:text-primary
              [&_blockquote]:border-l-2 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:text-white/50 [&_blockquote]:italic
              [&_table]:w-full [&_table]:border-collapse
              [&_th]:text-left [&_th]:text-white/80 [&_th]:p-2 [&_th]:border-b [&_th]:border-white/10 [&_th]:text-xs [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-wider
              [&_td]:text-white/60 [&_td]:p-2 [&_td]:border-b [&_td]:border-white/[0.05] [&_td]:text-sm
              [&_hr]:border-white/[0.06]"
          >
            <ReactMarkdown>{part.text}</ReactMarkdown>
          </div>
        )
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Loading Skeleton per Tab
   ═══════════════════════════════════════════════════════════════ */

function LoadingSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-4 py-2">
      {/* Header shimmer */}
      <div className="flex items-center gap-3">
        <motion.div
          className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20"
          animate={{ opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <div className="space-y-2 flex-1">
          <motion.div
            className="h-4 w-48 rounded-md bg-white/[0.06]"
            animate={{ opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.1 }}
          />
          <motion.div
            className="h-3 w-32 rounded-md bg-white/[0.04]"
            animate={{ opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.2 }}
          />
        </div>
      </div>

      {/* Content shimmer lines */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          className="h-3 rounded-md bg-white/[0.04]"
          style={{ width: `${70 + Math.sin(i * 1.5) * 25}%` }}
          animate={{ opacity: [0.15, 0.35, 0.15] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.08 }}
        />
      ))}

      {/* Code block shimmer */}
      <div className="rounded-xl border border-white/[0.06] bg-[#0a0a12] p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 mb-3">
          <div className="w-2.5 h-2.5 rounded-full bg-white/[0.08]" />
          <div className="w-2.5 h-2.5 rounded-full bg-white/[0.08]" />
          <div className="w-2.5 h-2.5 rounded-full bg-white/[0.08]" />
        </div>
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={`code-${i}`}
            className="h-3 rounded bg-white/[0.04]"
            style={{ width: `${50 + Math.cos(i * 2) * 30}%`, marginLeft: i > 0 && i < 4 ? "1rem" : 0 }}
            animate={{ opacity: [0.1, 0.25, 0.1] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 + i * 0.1 }}
          />
        ))}
      </div>

      {/* Status line */}
      <div className="flex items-center gap-2 pt-2">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
        <span className="text-xs text-muted-foreground/50">
          AI agent generating {label.toLowerCase()}…
        </span>
        <motion.span
          className="inline-flex gap-[3px] ml-0.5"
        >
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="w-1 h-1 rounded-full bg-purple-400/60"
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </motion.span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   Tab Badge — shows step status
   ═══════════════════════════════════════════════════════════════ */

function TabBadge({ status }: { status: "idle" | "running" | "done" }) {
  if (status === "running") {
    return (
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="ml-1.5 flex h-2 w-2"
      >
        <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-purple-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500" />
      </motion.span>
    );
  }
  if (status === "done") {
    return (
      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
        <Check className="w-3 h-3 ml-1 text-emerald-400" />
      </motion.span>
    );
  }
  return null;
}

/* ═══════════════════════════════════════════════════════════════
   Main Component: ResultsViewer
   ═══════════════════════════════════════════════════════════════ */

const TABS: TabDef[] = [
  {
    value: "requirements",
    label: "Requirements",
    icon: FileText,
    gradient: "from-violet-500 to-purple-600",
    glow: "shadow-violet-500/20",
    stepIndex: 0,
  },
  {
    value: "architecture",
    label: "Architecture",
    icon: Layers,
    gradient: "from-pink-500 to-rose-600",
    glow: "shadow-pink-500/20",
    stepIndex: 1,
  },
  {
    value: "code",
    label: "Code",
    icon: Code2,
    gradient: "from-cyan-500 to-blue-600",
    glow: "shadow-cyan-500/20",
    stepIndex: 2,
  },
  {
    value: "tests",
    label: "Test Cases",
    icon: TestTube2,
    gradient: "from-emerald-500 to-green-600",
    glow: "shadow-emerald-500/20",
    stepIndex: 3,
  },
];

export function ResultsViewer({
  requirements,
  architecture,
  code,
  testCases,
  idea,
  loading = false,
  activeStep = -1,
}: ResultsViewerProps) {
  const contentMap: Record<string, string> = {
    requirements,
    architecture,
    code,
    tests: testCases,
  };

  function getTabStatus(stepIndex: number): "idle" | "running" | "done" {
    if (!loading && (activeStep === -1 || activeStep > 3)) {
      return contentMap[TABS[stepIndex].value] ? "done" : "idle";
    }
    if (stepIndex < activeStep) return "done";
    if (stepIndex === activeStep) return "running";
    return "idle";
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <Tabs defaultValue="requirements" className="w-full">
        {/* ─── Tab Header ─── */}
        <div className="flex items-center justify-between mb-5 gap-4 flex-wrap">
          <TabsList className="bg-[#0c0c14]/80 border-white/[0.06] p-1.5 rounded-2xl">
            {TABS.map((tab) => {
              const status = getTabStatus(tab.stepIndex);
              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="gap-2 rounded-xl px-4 py-2 data-[state=active]:bg-white/[0.08] data-[state=active]:shadow-lg relative"
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <TabBadge status={status} />
                </TabsTrigger>
              );
            })}
          </TabsList>

          {/* Progress indicator */}
          {loading && activeStep >= 0 && activeStep <= 3 && (
            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
              <span className="text-xs text-purple-300 font-medium">
                Step {activeStep + 1} of {TABS.length}
              </span>
              <div className="flex gap-1 ml-1">
                {TABS.map((_, i) => (
                  <div
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                      i < activeStep
                        ? "bg-emerald-400"
                        : i === activeStep
                        ? "bg-purple-400 animate-pulse"
                        : "bg-white/10"
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </div>

        {/* ─── Tab Panels ─── */}
        {TABS.map((tab) => {
          const content = contentMap[tab.value];
          const status = getTabStatus(tab.stepIndex);
          const isLoading = status === "running" || (status === "idle" && loading);
          const isEmpty = !content || content.trim().length === 0;

          return (
            <TabsContent key={tab.value} value={tab.value}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${tab.value}-${isLoading ? "loading" : "content"}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                >
                  {tab.value === "code" && !isLoading && !isEmpty ? (
                    /* ── Full-bleed v0-style IDE — no card wrapper ── */
                    <CodeEditor code={content} idea={idea} />
                  ) : (
                    <Card className="glass-card overflow-hidden">
                      <div className={`h-[2px] bg-gradient-to-r ${tab.gradient}`} />
                      <CardContent className="p-6">
                        {isLoading && isEmpty ? (
                          <LoadingSkeleton label={tab.label} />
                        ) : isEmpty ? (
                          <div className="py-12 text-center">
                            <tab.icon className="w-10 h-10 text-muted-foreground/20 mx-auto mb-3" />
                            <p className="text-sm text-muted-foreground/40">
                              No {tab.label.toLowerCase()} generated yet.
                            </p>
                            <p className="text-xs text-muted-foreground/25 mt-1">
                              Run the AI workflow to generate content.
                            </p>
                          </div>
                        ) : tab.value === "architecture" ? (
                          <>
                            <ArchitectureDiagram architecture={content} />
                            <div className="mt-4 border-t border-white/[0.06] pt-4">
                              <div className="flex justify-end mb-3">
                                <CopyButton text={content} className="border border-white/[0.06]" />
                              </div>
                              <EnhancedMarkdown content={content} />
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex justify-end mb-4">
                              <CopyButton text={content} className="border border-white/[0.06]" />
                            </div>
                            <EnhancedMarkdown content={content} />
                          </>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </motion.div>
              </AnimatePresence>
            </TabsContent>
          );
        })}
      </Tabs>
    </motion.div>
  );
}
