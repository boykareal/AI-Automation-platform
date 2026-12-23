"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import axios from "axios";
import {
  ArrowLeft,
  BookOpen,
  Bot,
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { WorkflowIcon } from "@/components/icons/WorkflowIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const darkPanel =
  "rounded-3xl border border-white/10 bg-white/[0.04] shadow-[0_20px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl";
const inputStyle =
  "h-11 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white placeholder:text-zinc-500 transition outline-none focus-visible:border-white/25 focus-visible:ring-2 focus-visible:ring-white/10";
const textareaStyle =
  "w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-sm leading-relaxed text-white placeholder:text-zinc-500 transition outline-none focus:border-white/25 focus:ring-2 focus:ring-white/10";
const ghostBtn =
  "rounded-xl border border-white/10 bg-white/[0.05] text-zinc-300 transition hover:bg-white/10 hover:text-white";
const whiteBtn =
  "rounded-xl border-0 bg-white text-zinc-900 transition hover:bg-zinc-200 hover:text-zinc-900";

const SUGGESTED_TOOLS = [
  "web_search",
  "http_request",
  "email_sender",
  "slack_notifier",
  "calendar",
  "database_query",
];

interface CreatedAgent {
  _id: string;
  name: string;
  knowledgeBase: string;
  instructions: string;
  tools: string[];
  isActive: boolean;
}

export default function CreateAgentPage() {
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [knowledgeBase, setKnowledgeBase] = useState("");
  const [tools, setTools] = useState<string[]>([]);
  const [toolInput, setToolInput] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdAgent, setCreatedAgent] = useState<CreatedAgent | null>(null);

  function addTool(rawValue: string) {
    const cleaned = rawValue.trim();
    if (!cleaned) return;

    const alreadyExists = tools.some(
      (tool) => tool.toLowerCase() === cleaned.toLowerCase()
    );
    if (!alreadyExists) {
      setTools((prev) => [...prev, cleaned]);
    }
    setToolInput("");
  }

  function removeTool(toolToRemove: string) {
    setTools((prev) => prev.filter((tool) => tool !== toolToRemove));
  }

  function handleToolKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTool(toolInput);
    }
  }

  function handleReset() {
    setName("");
    setInstructions("");
    setKnowledgeBase("");
    setTools([]);
    setToolInput("");
    setIsActive(true);
    setError(null);
    setCreatedAgent(null);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedInstructions = instructions.trim();
    const trimmedKnowledgeBase = knowledgeBase.trim();

    if (!trimmedName || !trimmedInstructions || !trimmedKnowledgeBase) {
      setError("Please fill in the agent name, instructions, and knowledge base.");
      return;
    }

    const pendingTool = toolInput.trim();
    const finalTools =
      pendingTool && !tools.some((t) => t.toLowerCase() === pendingTool.toLowerCase())
        ? [...tools, pendingTool]
        : tools;

    try {
      setSubmitting(true);
      const response = await axios.post("/api/agents/newagents", {
        name: trimmedName,
        instructions: trimmedInstructions,
        knowledgeBase: trimmedKnowledgeBase,
        tools: finalTools,
        isActive,
      });

      if (response.status === 201) {
        setCreatedAgent(response.data.message);
        setTools(finalTools);
        setToolInput("");
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Could not create agent. Please try again."
        );
      } else {
        setError("Something went wrong while creating the agent.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-24 h-[380px] w-[520px] -translate-x-1/2 rounded-full bg-white/[0.04] blur-[140px]"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="z-30 flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
          <Link href="/home" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-white text-zinc-900">
              <WorkflowIcon />
            </span>
            <span className="text-sm font-medium tracking-tight">
              Automus.AI
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link href="/agents">
              <Button variant="outline" className={`h-9 px-3.5 text-xs ${ghostBtn}`}>
                <Bot className="size-4" />
                My Agents
              </Button>
            </Link>
            <Link href="/home">
              <Button variant="outline" className={`h-9 px-3.5 text-xs ${ghostBtn}`}>
                <ArrowLeft className="size-4" />
                Home
              </Button>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-zinc-300">
                <Sparkles className="size-3.5 text-zinc-300" />
                Agent Builder
              </p>
              <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Create a new agent
              </h1>
              <p className="mt-1.5 text-sm text-zinc-400">
                Configure your agent&apos;s identity, instructions, knowledge base, and connected tools.
              </p>
            </div>
          </div>

          {createdAgent && (
            <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.08] p-4 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-medium text-white">
                    {createdAgent.name} is ready
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-200/75">
                    Agent saved with ID{" "}
                    <code className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[11px] text-emerald-100">
                      {createdAgent._id}
                    </code>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  className={`h-9 px-3.5 text-xs ${ghostBtn}`}
                >
                  Create Another
                </Button>
                <Link href="/agents">
                  <Button className={`h-9 px-3.5 text-xs ${whiteBtn}`}>
                    View My Agents
                  </Button>
                </Link>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSubmit}
              className={`lg:col-span-7 ${darkPanel} flex flex-col gap-6 p-6 sm:p-8`}
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor="agent-name" className="text-sm font-medium text-zinc-200">
                  Agent Name
                </Label>
                <Input
                  id="agent-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Customer Support Assistant"
                  className={inputStyle}
                  required
                />
                <p className="text-xs text-zinc-500">
                  Give your agent a short, recognizable name inside your workspace.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="agent-instructions"
                    className="flex items-center gap-1.5 text-sm font-medium text-zinc-200"
                  >
                    <Sparkles className="size-3.5 text-zinc-400" />
                    System Instructions
                  </Label>
                  <span className="text-xs text-zinc-500">
                    {instructions.length} chars
                  </span>
                </div>
                <textarea
                  id="agent-instructions"
                  rows={5}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Define how this agent should think, respond, and handle edge cases. e.g. You are a concise support agent. Always answer using the knowledge base and escalate billing issues..."
                  className={textareaStyle}
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="agent-knowledge"
                    className="flex items-center gap-1.5 text-sm font-medium text-zinc-200"
                  >
                    <BookOpen className="size-3.5 text-zinc-400" />
                    Knowledge Base
                  </Label>
                  <span className="text-xs text-zinc-500">
                    {knowledgeBase.length} chars
                  </span>
                </div>
                <textarea
                  id="agent-knowledge"
                  rows={5}
                  value={knowledgeBase}
                  onChange={(e) => setKnowledgeBase(e.target.value)}
                  placeholder="Paste product docs, FAQs, policies, or reference context the agent should rely on..."
                  className={textareaStyle}
                  required
                />
              </div>

              <div className="flex flex-col gap-3">
                <Label
                  htmlFor="agent-tools"
                  className="flex items-center gap-1.5 text-sm font-medium text-zinc-200"
                >
                  <Wrench className="size-3.5 text-zinc-400" />
                  Tools
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="agent-tools"
                    type="text"
                    value={toolInput}
                    onChange={(e) => setToolInput(e.target.value)}
                    onKeyDown={handleToolKeyDown}
                    placeholder="Type a tool name and press Enter..."
                    className={inputStyle}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => addTool(toolInput)}
                    className={`h-11 shrink-0 px-4 ${ghostBtn}`}
                  >
                    <Plus className="size-4" />
                    Add
                  </Button>
                </div>

                {tools.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {tools.map((tool) => (
                      <span
                        key={tool}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.08] px-2.5 py-1 text-xs font-medium text-zinc-100"
                      >
                        {tool}
                        <button
                          type="button"
                          onClick={() => removeTool(tool)}
                          aria-label={`Remove ${tool}`}
                          className="rounded-sm text-zinc-400 transition hover:text-white"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="mr-1 text-xs text-zinc-500">Quick add:</span>
                  {SUGGESTED_TOOLS.filter((tool) => !tools.includes(tool)).map(
                    (tool) => (
                      <button
                        key={tool}
                        type="button"
                        onClick={() => addTool(tool)}
                        className="rounded-lg border border-white/10 bg-white/[0.02] px-2 py-1 text-[11px] text-zinc-400 transition hover:border-white/25 hover:bg-white/[0.06] hover:text-white"
                      >
                        + {tool}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3.5">
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    Active on creation
                  </p>
                  <p className="text-xs text-zinc-500">
                    Allow this agent to be invoked right after saving.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  aria-label="Toggle agent active status"
                  onClick={() => setIsActive((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition ${
                    isActive
                      ? "border-white/20 bg-white"
                      : "border-white/10 bg-white/10"
                  }`}
                >
                  <span
                    className={`inline-block size-4 rounded-full transition-transform ${
                      isActive
                        ? "translate-x-6 bg-zinc-900"
                        : "translate-x-1 bg-zinc-400"
                    }`}
                  />
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-xs text-red-300"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  disabled={submitting}
                  className={`h-11 px-5 text-sm ${ghostBtn}`}
                >
                  Reset
                </Button>

                <Button
                  type="submit"
                  disabled={submitting}
                  className={`h-11 px-6 text-sm font-medium ${whiteBtn}`}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" />
                      Create Agent
                    </>
                  )}
                </Button>
              </div>
            </form>

            <aside className="lg:col-span-5">
              <div className={`${darkPanel} sticky top-6 p-6`}>
                <div className="mb-5 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                    Live Preview
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      isActive
                        ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-300"
                        : "border-white/10 bg-white/[0.04] text-zinc-400"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        isActive ? "bg-emerald-400" : "bg-zinc-500"
                      }`}
                    />
                    {isActive ? "Active" : "Paused"}
                  </span>
                </div>

                <div className="flex items-center gap-3.5">
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-zinc-900 shadow-[0_10px_30px_rgba(255,255,255,0.1)]">
                    <Bot className="size-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold tracking-tight text-white">
                      {name.trim() || "Untitled Agent"}
                    </h2>
                    <p className="text-xs text-zinc-500">
                      {tools.length} {tools.length === 1 ? "tool" : "tools"} attached
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                      <Sparkles className="size-3" />
                      Instructions
                    </p>
                    <p className="line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                      {instructions.trim() ||
                        "Your agent's behavior and response rules will appear here."}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                      <BookOpen className="size-3" />
                      Knowledge Base
                    </p>
                    <p className="line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                      {knowledgeBase.trim() ||
                        "Reference context, docs, and FAQs will appear here."}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                      <Wrench className="size-3" />
                      Tools
                    </p>
                    {tools.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {tools.map((tool) => (
                          <span
                            key={tool}
                            className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[11px] text-zinc-200"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-500">No tools added yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
