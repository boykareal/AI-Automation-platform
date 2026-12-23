"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Bot,
  Eye,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { WorkflowIcon } from "@/components/icons/WorkflowIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AgentStatusFilter, IAgentClient } from "@/types/agent";

const darkPanel =
  "rounded-3xl border border-white/10 bg-white/[0.04] shadow-[0_20px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl";
const ghostBtn =
  "rounded-xl border border-white/10 bg-white/[0.05] text-zinc-300 transition hover:bg-white/10 hover:text-white";
const whiteBtn =
  "rounded-xl border-0 bg-white text-zinc-900 transition hover:bg-zinc-200 hover:text-zinc-900";

function formatDate(iso?: string) {
  if (!iso) return "Just now";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<IAgentClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AgentStatusFilter>("all");

  const [selectedAgent, setSelectedAgent] = useState<IAgentClient | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchAgents = useCallback(async (isRefresh = false) => {
    try {
      setError(null);
      setUnauthorized(false);
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await axios.get("/api/agents/newagents");
      const data = Array.isArray(response.data?.message)
        ? response.data.message
        : [];
      setAgents(data);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          setUnauthorized(true);
          setError("Please sign in to view your agents.");
        } else {
          setError(
            err.response?.data?.message ||
              "Could not load agents. Please try again."
          );
        }
      } else {
        setError("Something went wrong while fetching your agents.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchAgents();
  }, [fetchAgents]);

  async function handleInspect(agent: IAgentClient) {
    setSelectedAgent(agent);
    setDetailError(null);
    setLoadingDetail(true);

    try {
      const response = await axios.get(`/api/agents/newagents/${agent._id}`);
      if (response.data?.message) {
        setSelectedAgent(response.data.message);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setDetailError(
          err.response?.data?.message || "Could not refresh agent details."
        );
      } else {
        setDetailError("Could not refresh agent details.");
      }
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleToggleActive(agent: IAgentClient) {
    const nextStatus = !agent.isActive;
    try {
      setTogglingId(agent._id);
      setError(null);
      setDetailError(null);

      const response = await axios.patch(`/api/agents/newagents/${agent._id}`, {
        isActive: nextStatus,
      });

      const updated: IAgentClient = response.data?.message ?? {
        ...agent,
        isActive: nextStatus,
      };

      setAgents((prev) =>
        prev.map((item) => (item._id === agent._id ? updated : item))
      );
      if (selectedAgent?._id === agent._id) {
        setSelectedAgent(updated);
      }
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message ||
          "Could not update agent status. Please try again."
        : "Something went wrong while updating the agent status.";
      setError(message);
      if (selectedAgent?._id === agent._id) {
        setDetailError(message);
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(agentId: string) {
    try {
      setDeletingId(agentId);
      setError(null);
      await axios.delete(`/api/agents/newagents/${agentId}`);
      setAgents((prev) => prev.filter((agent) => agent._id !== agentId));
      setConfirmDeleteId(null);
      if (selectedAgent?._id === agentId) {
        setSelectedAgent(null);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Could not delete agent. Please try again."
        );
      } else {
        setError("Something went wrong while deleting the agent.");
      }
    } finally {
      setDeletingId(null);
    }
  }

  const filteredAgents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return agents.filter((agent) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && agent.isActive) ||
        (statusFilter === "paused" && !agent.isActive);

      if (!matchesStatus) return false;
      if (!query) return true;

      return (
        agent.name.toLowerCase().includes(query) ||
        agent.instructions.toLowerCase().includes(query) ||
        agent.knowledgeBase.toLowerCase().includes(query) ||
        agent.tools.some((tool) => tool.toLowerCase().includes(query))
      );
    });
  }, [agents, searchQuery, statusFilter]);

  const activeCount = useMemo(
    () => agents.filter((agent) => agent.isActive).length,
    [agents]
  );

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
            <Link href="/home">
              <Button
                variant="outline"
                className={`h-9 px-3.5 text-xs ${ghostBtn}`}
              >
                <ArrowLeft className="size-4" />
                Home
              </Button>
            </Link>
            <Link href="/agents/newagents">
              <Button className={`h-9 px-3.5 text-xs font-medium ${whiteBtn}`}>
                <Plus className="size-4" />
                New Agent
              </Button>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-zinc-300">
                <Bot className="size-3.5 text-zinc-300" />
                Workspace Agents
              </p>
              <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                My Agents
              </h1>
              <p className="mt-1.5 text-sm text-zinc-400">
                {loading
                  ? "Loading your agents..."
                  : `${agents.length} total · ${activeCount} active`}
              </p>
            </div>

            {!unauthorized && (
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search agents or tools..."
                    className="h-10 rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 outline-none focus-visible:border-white/25 focus-visible:ring-2 focus-visible:ring-white/10"
                  />
                </div>

                <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.04] p-1">
                  {(["all", "active", "paused"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                        statusFilter === status
                          ? "bg-white text-zinc-900"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void fetchAgents(true)}
                  disabled={loading || refreshing}
                  aria-label="Refresh agents"
                  className={`size-10 p-0 ${ghostBtn}`}
                >
                  <RefreshCw
                    className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                  />
                </Button>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 flex flex-col gap-3 rounded-2xl border border-red-400/20 bg-red-500/10 p-4 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2.5 text-sm text-red-200">
                <AlertCircle className="size-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
              {unauthorized ? (
                <Link href="/login">
                  <Button className={`h-8 px-3.5 text-xs ${whiteBtn}`}>
                    Sign In
                  </Button>
                </Link>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void fetchAgents(true)}
                  className={`h-8 px-3 text-xs ${ghostBtn}`}
                >
                  Retry
                </Button>
              )}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className={`${darkPanel} flex h-72 flex-col justify-between p-6`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="size-11 animate-pulse rounded-2xl bg-white/10" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-2/3 animate-pulse rounded-md bg-white/10" />
                        <div className="h-3 w-1/3 animate-pulse rounded-md bg-white/[0.06]" />
                      </div>
                    </div>
                    <div className="space-y-2 pt-2">
                      <div className="h-3 w-full animate-pulse rounded-md bg-white/[0.06]" />
                      <div className="h-3 w-5/6 animate-pulse rounded-md bg-white/[0.06]" />
                      <div className="h-3 w-2/3 animate-pulse rounded-md bg-white/[0.06]" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-4">
                    <div className="h-3 w-20 animate-pulse rounded-md bg-white/[0.06]" />
                    <div className="h-8 w-24 animate-pulse rounded-xl bg-white/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : !unauthorized && agents.length === 0 && !error ? (
            <div
              className={`${darkPanel} mx-auto flex max-w-lg flex-col items-center px-6 py-14 text-center`}
            >
              <div className="grid size-14 place-items-center rounded-2xl bg-white text-zinc-900 shadow-[0_10px_40px_rgba(255,255,255,0.12)]">
                <Bot className="size-7" />
              </div>
              <h2 className="mt-5 text-lg font-semibold tracking-tight text-white">
                No agents yet
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-zinc-400">
                Create your first AI agent with custom instructions, knowledge
                base context, and tools.
              </p>
              <Link href="/agents/newagents" className="mt-6">
                <Button className={`h-10 px-5 text-sm font-medium ${whiteBtn}`}>
                  <Plus className="size-4" />
                  Create Your First Agent
                </Button>
              </Link>
            </div>
          ) : !unauthorized && filteredAgents.length === 0 && !error ? (
            <div
              className={`${darkPanel} mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center`}
            >
              <Search className="size-8 text-zinc-500" />
              <h2 className="mt-4 text-base font-semibold text-white">
                No matching agents
              </h2>
              <p className="mt-1 text-sm text-zinc-400">
                Try adjusting your search query or status filter.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className={`mt-5 h-9 px-4 text-xs ${ghostBtn}`}
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            !unauthorized && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredAgents.map((agent) => {
                  const isConfirmingDelete = confirmDeleteId === agent._id;
                  const isDeleting = deletingId === agent._id;
                  const isToggling = togglingId === agent._id;
                  const visibleTools = agent.tools.slice(0, 3);
                  const hiddenToolCount =
                    agent.tools.length - visibleTools.length;

                  return (
                    <article
                      key={agent._id}
                      className={`${darkPanel} flex flex-col justify-between p-6 transition hover:border-white/20 hover:bg-white/[0.06]`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-zinc-900 shadow-[0_8px_24px_rgba(255,255,255,0.1)]">
                              <Bot className="size-5" />
                            </div>
                            <div className="min-w-0">
                              <h2 className="truncate text-base font-semibold tracking-tight text-white">
                                {agent.name}
                              </h2>
                              <p className="text-xs text-zinc-500">
                                {agent.tools.length}{" "}
                                {agent.tools.length === 1 ? "tool" : "tools"}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                              agent.isActive
                                ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-300"
                                : "border-white/10 bg-white/[0.04] text-zinc-400"
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                agent.isActive
                                  ? "bg-emerald-400"
                                  : "bg-zinc-500"
                              }`}
                            />
                            {agent.isActive ? "Active" : "Paused"}
                          </span>
                        </div>

                        <div className="mt-5 space-y-3">
                          <div>
                            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                              <Sparkles className="size-3" />
                              Instructions
                            </p>
                            <p className="line-clamp-3 text-xs leading-relaxed text-zinc-300">
                              {agent.instructions}
                            </p>
                          </div>

                          <div>
                            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                              <BookOpen className="size-3" />
                              Knowledge Base
                            </p>
                            <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                              {agent.knowledgeBase}
                            </p>
                          </div>

                          {agent.tools.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {visibleTools.map((tool) => (
                                <span
                                  key={tool}
                                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-200"
                                >
                                  <Wrench className="size-2.5 text-zinc-400" />
                                  {tool}
                                </span>
                              ))}
                              {hiddenToolCount > 0 && (
                                <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] text-zinc-400">
                                  +{hiddenToolCount} more
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-2 border-t border-white/10 pt-4">
                        <span className="text-[11px] text-zinc-500">
                          {formatDate(agent.createdAt)}
                        </span>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className={`h-8 px-2.5 text-xs ${ghostBtn}`}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => void handleDelete(agent._id)}
                              className="h-8 rounded-xl border border-red-400/30 bg-red-500/20 px-2.5 text-xs text-red-200 hover:bg-red-500/30 hover:text-white"
                            >
                              {isDeleting ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                "Confirm"
                              )}
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={isToggling}
                              aria-label={`${agent.isActive ? "Pause" : "Activate"} ${agent.name}`}
                              title={agent.isActive ? "Pause agent" : "Activate agent"}
                              onClick={() => void handleToggleActive(agent)}
                              className={`h-8 px-2.5 text-xs ${
                                agent.isActive
                                  ? ghostBtn
                                  : "rounded-xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-200 transition hover:bg-emerald-500/20 hover:text-white"
                              }`}
                            >
                              {isToggling ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : agent.isActive ? (
                                <>
                                  <Pause className="size-3.5" />
                                  Pause
                                </>
                              ) : (
                                <>
                                  <Play className="size-3.5" />
                                  Activate
                                </>
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => void handleInspect(agent)}
                              className={`h-8 px-2.5 text-xs ${ghostBtn}`}
                            >
                              <Eye className="size-3.5" />
                              View
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              aria-label={`Delete ${agent.name}`}
                              onClick={() => setConfirmDeleteId(agent._id)}
                              className="size-8 rounded-xl border border-white/10 bg-white/[0.04] p-0 text-zinc-400 transition hover:border-red-400/30 hover:bg-red-500/10 hover:text-red-300"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          )}
        </main>
      </div>

      {selectedAgent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-detail-title"
          onClick={() => setSelectedAgent(null)}
        >
          <div
            className="w-full max-w-2xl rounded-3xl border border-white/10 bg-[#1d2026]/95 p-6 text-white shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-zinc-900">
                  <Bot className="size-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="agent-detail-title"
                      className="truncate text-lg font-semibold tracking-tight"
                    >
                      {selectedAgent.name}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        selectedAgent.isActive
                          ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-300"
                          : "border-white/10 bg-white/[0.04] text-zinc-400"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          selectedAgent.isActive
                            ? "bg-emerald-400"
                            : "bg-zinc-500"
                        }`}
                      />
                      {selectedAgent.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500">
                    <code className="font-mono text-[11px] text-zinc-400">
                      {selectedAgent._id}
                    </code>
                    {loadingDetail && (
                      <Loader2 className="size-3 animate-spin text-zinc-400" />
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close agent details"
                onClick={() => setSelectedAgent(null)}
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.05] text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            {detailError && (
              <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                {detailError}
              </div>
            )}

            <div className="mt-6 max-h-[60vh] space-y-4 overflow-y-auto pr-1">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <Sparkles className="size-3" />
                  System Instructions
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                  {selectedAgent.instructions}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <BookOpen className="size-3" />
                  Knowledge Base
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                  {selectedAgent.knowledgeBase}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <Wrench className="size-3" />
                  Tools
                </p>
                {selectedAgent.tools.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedAgent.tools.map((tool) => (
                      <span
                        key={tool}
                        className="rounded-lg border border-white/15 bg-white/[0.08] px-2.5 py-1 text-xs font-medium text-zinc-100"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">No tools attached.</p>
                )}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
              <span className="text-xs text-zinc-500">
                Created {formatDate(selectedAgent.createdAt)}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={togglingId === selectedAgent._id}
                  onClick={() => void handleToggleActive(selectedAgent)}
                  className={`h-9 px-3.5 text-xs ${
                    selectedAgent.isActive
                      ? ghostBtn
                      : "rounded-xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-200 transition hover:bg-emerald-500/20 hover:text-white"
                  }`}
                >
                  {togglingId === selectedAgent._id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : selectedAgent.isActive ? (
                    <Pause className="size-3.5" />
                  ) : (
                    <Play className="size-3.5" />
                  )}
                  {selectedAgent.isActive ? "Pause Agent" : "Activate Agent"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={deletingId === selectedAgent._id}
                  onClick={() => void handleDelete(selectedAgent._id)}
                  className="h-9 rounded-xl border border-red-400/25 bg-red-500/10 px-3.5 text-xs text-red-200 hover:bg-red-500/20 hover:text-white"
                >
                  {deletingId === selectedAgent._id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  Delete Agent
                </Button>
                <Button
                  type="button"
                  onClick={() => setSelectedAgent(null)}
                  className={`h-9 px-4 text-xs font-medium ${whiteBtn}`}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

