"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import {
  AlertCircle,
  ArrowUp,
  Bot,
  Check,
  ChevronDown,
  Loader2,
  LogOut,
  Plus,
  Settings2,
  Sparkles,
  SquarePen,
  UserRound,
} from "lucide-react";
import { WorkflowIcon } from "@/components/icons/WorkflowIcon";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RootState } from "@/redux/store";
import { clearUserData, IUserClient } from "@/redux/userSlice";
import type { IAgentClient } from "@/types/agent";
import type { IChatMessage } from "@/types/chat";

const hideScrollbar =
  "[-ms-overflow-style-none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";
const darkPanel =
  "border border-white/10 bg-white/[0.04] shadow-[0_20px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl";
const menuContent =
  "rounded-2xl border border-white/10 bg-[#1d2026]/95 p-1.5 text-zinc-100 shadow-2xl shadow-black/50 backdrop-blur-xl";
const menuItem = "rounded-xl text-zinc-300 focus:bg-white/10 focus:text-white";
const menuSeparator = "bg-white/10";
const iconBtn =
  "size-9 rounded-xl border border-white/10 bg-white/[0.05] p-0 text-zinc-300 hover:bg-white/10 hover:text-white";
const whiteBtn =
  "rounded-xl border-0 bg-white text-zinc-900 hover:bg-zinc-200 hover:text-zinc-900";

export default function HomePage() {
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [threadId, setThreadId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const [agents, setAgents] = useState<IAgentClient[]>([]);
  const [agentsLoading, setAgentsLoading] = useState(true);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const router = useRouter();
  const dispatch = useDispatch();
  const userData: IUserClient | null = useSelector(
    (state: RootState) => state.user.userData
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => {
    let cancelled = false;

    async function loadAgents() {
      try {
        setAgentsLoading(true);
        const response = await axios.get("/api/agents/newagents");
        if (!cancelled && Array.isArray(response.data?.message)) {
          setAgents(response.data.message);
        }
      } catch {
        // Keep General Assistant available even if agents fail to load (e.g. signed out)
      } finally {
        if (!cancelled) {
          setAgentsLoading(false);
        }
      }
    }

    void loadAgents();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedAgent =
    agents.find((agent) => agent._id === selectedAgentId) ?? null;

  async function handleLogout() {
    try {
      setLogoutLoading(true);
      const response = await axios.post("/api/auth/logout");
      if (response.status === 200) {
        dispatch(clearUserData());
        router.replace("/login");
      }
    } catch (err) {
      console.log(err);
    } finally {
      setLogoutLoading(false);
    }
  }

  function handleSelectAgent(agentId: string | null) {
    if (sending || agentId === selectedAgentId) return;
    setSelectedAgentId(agentId);
    setMessages([]);
    setThreadId(null);
    setError(null);
    setUnauthorized(false);
    textareaRef.current?.focus();
  }

  function handleNewChat() {
    if (sending) return;
    setMessages([]);
    setThreadId(null);
    setError(null);
    setUnauthorized(false);
    setInput("");
    textareaRef.current?.focus();
  }

  async function sendMessage() {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMessage: IChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    setError(null);
    setUnauthorized(false);
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setSending(true);

    const assistantId = crypto.randomUUID();
    let hasCreatedAssistantBubble = false;
    let accumulatedText = "";

    const appendToken = (chunkText: string) => {
      accumulatedText += chunkText;
      if (!hasCreatedAssistantBubble) {
        hasCreatedAssistantBubble = true;
        setMessages((prev) => [
          ...prev,
          {
            id: assistantId,
            role: "assistant",
            content: accumulatedText,
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantId ? { ...msg, content: accumulatedText } : msg
          )
        );
      }
    };

    try {
      const response = await fetch("/api/chatagent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          ...(threadId ? { threadId } : {}),
          ...(selectedAgentId ? { agentId: selectedAgentId } : {}),
        }),
      });

      if (!response.ok) {
        let errMessage = "Could not send message. Please try again.";
        try {
          const data = await response.json();
          if (typeof data?.message === "string" && data.message) {
            errMessage = data.message;
          }
        } catch {
          // ignore non-JSON error body
        }

        if (response.status === 401) {
          setUnauthorized(true);
          setError("Please sign in to chat with Automus.AI.");
        } else {
          setError(errMessage);
        }
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response stream unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const clean = line.trim();
          if (!clean) continue;

          const event = JSON.parse(clean) as {
            type?: string;
            threadId?: string;
            content?: string;
            message?: string;
          };

          if (event.type === "meta" && typeof event.threadId === "string") {
            setThreadId(event.threadId);
          } else if (
            event.type === "token" &&
            typeof event.content === "string" &&
            event.content
          ) {
            appendToken(event.content);
          } else if (event.type === "error") {
            setError(
              event.message || "Could not send message. Please try again."
            );
          }
        }
      }

      if (!hasCreatedAssistantBubble && !accumulatedText) {
        appendToken("I didn't receive a text response.");
      }
    } catch {
      setError("Something went wrong while sending your message.");
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  }

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]"
      />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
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
            {messages.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={handleNewChat}
                disabled={sending}
                aria-label="Start new chat"
                title="New chat"
                className={iconBtn}
              >
                <SquarePen className="size-4" />
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="outline" className={iconBtn} />}
              >
                <WorkflowIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className={`w-56 ${menuContent}`}
              >
                <DropdownMenuItem className={menuItem}>
                  <Link
                    href="/agents"
                    className="flex w-full items-center gap-2.5 py-2.5 hover:text-white"
                  >
                    <Bot />
                    My Agents
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator className={menuSeparator} />
                <DropdownMenuItem className={menuItem}>
                  <Link
                    href="/agents/newagents"
                    className="flex w-full items-center gap-2.5 py-2.5 hover:text-white"
                  >
                    <Plus />
                    Create New Agent
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator className={menuSeparator} />
                <DropdownMenuItem className={menuItem}>
                  <Link
                    href="/integrations"
                    className="flex w-full items-center gap-2.5 py-2.5 hover:text-white"
                  >
                    <Settings2 />
                    Integrations
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Open profile menu"
                    className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.05]"
                  />
                }
              >
                {userData?.profilePicture ? (
                  <img
                    src={userData.profilePicture}
                    alt="Profile"
                    referrerPolicy="no-referrer"
                    className="size-full object-cover"
                  />
                ) : (
                  <UserRound size={17} className="text-zinc-300" />
                )}
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className={`w-64 ${menuContent}`}
              >
                <div className="flex items-center gap-3 px-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {userData?.name || "user"}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {userData?.email || "email"}
                    </p>
                  </div>
                </div>

                <DropdownMenuSeparator className={menuSeparator} />

                <DropdownMenuItem
                  onClick={() => {
                    void handleLogout();
                  }}
                  className="cursor-pointer gap-2.5 rounded-xl py-2.5 text-red-400 focus:bg-red-500/10 focus:text-red-400"
                >
                  {logoutLoading ? (
                    "logging out..."
                  ) : (
                    <>
                      <LogOut size={16} /> logout
                    </>
                  )}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col">
          <section className="flex min-h-0 flex-1 flex-col">
            <div className={`min-h-0 flex-1 overflow-y-auto ${hideScrollbar}`}>
              <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-5 px-4 py-8 sm:px-6">
                {messages.length === 0 && (
                  <div className="flex flex-1 flex-col items-center justify-center pb-8 text-center">
                    <div className="mb-7 grid size-14 place-items-center rounded-2xl bg-white text-zinc-900 shadow-[0_10px_40px_rgba(255,255,255,0.12)]">
                      {selectedAgent ? <Bot className="size-7" /> : <WorkflowIcon />}
                    </div>
                    <p className="text-base text-violet-300/80">
                      {selectedAgent
                        ? `Chatting with ${selectedAgent.name}`
                        : `Hi, ${userData?.name || "User"}`}
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                      Can I help you with anything?
                    </h1>
                    <p className="mt-4 max-w-sm text-xs leading-5 text-zinc-500">
                      {selectedAgent
                        ? selectedAgent.instructions
                        : "Ask questions, automate tasks, or upload an image to prepare an Instagram post."}
                    </p>
                  </div>
                )}

                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {message.role === "assistant" && (
                      <div className="mr-3 mt-1 grid size-8 shrink-0 place-items-center rounded-lg bg-white text-zinc-900">
                        <WorkflowIcon />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words sm:max-w-[78%] ${
                        message.role === "user"
                          ? "rounded-br-sm border border-white/15 bg-white/[0.1] text-white"
                          : "rounded-bl-sm border border-white/10 bg-white/[0.04] text-zinc-200 backdrop-blur-xl"
                      }`}
                    >
                      {message.content}
                    </div>
                  </div>
                ))}

                {sending &&
                  messages[messages.length - 1]?.role !== "assistant" && (
                    <div className="flex justify-start">
                      <div className="mr-3 mt-1 grid size-8 shrink-0 place-items-center rounded-lg bg-white text-zinc-900">
                        <WorkflowIcon />
                      </div>
                      <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-zinc-400 backdrop-blur-xl">
                        <Loader2 className="size-4 animate-spin" />
                        Thinking...
                      </div>
                    </div>
                  )}

                <div ref={messagesEndRef} />
              </div>
            </div>

            <div className="shrink-0 px-4 pb-5 pt-2 sm:px-6 sm:pb-6">
              <div className="mx-auto w-full max-w-3xl">
                {error && (
                  <div
                    role="alert"
                    className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-2.5 text-xs text-red-200 backdrop-blur-xl"
                  >
                    <div className="flex items-center gap-2">
                      <AlertCircle className="size-4 shrink-0 text-red-400" />
                      <span>{error}</span>
                    </div>
                    {unauthorized && (
                      <Link href="/login">
                        <Button className={`h-7 px-3 text-xs ${whiteBtn}`}>
                          Sign In
                        </Button>
                      </Link>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleSubmit}
                  className={`flex flex-col gap-2 rounded-3xl p-2.5 pl-3.5 ${darkPanel}`}
                >
                  <div className="flex items-end gap-2">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={
                        selectedAgent
                          ? `Message ${selectedAgent.name}...`
                          : "Ask Automus.AI anything..."
                      }
                      disabled={sending}
                      className={`max-h-40 min-h-[28px] flex-1 resize-none bg-transparent py-1.5 text-sm leading-6 text-white placeholder:text-zinc-500 outline-none disabled:opacity-60 ${hideScrollbar}`}
                    />

                    <Button
                      type="submit"
                      disabled={sending || !input.trim()}
                      aria-label="Send message"
                      className={`size-10 shrink-0 p-0 ${whiteBtn}`}
                    >
                      {sending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <ArrowUp className="size-4" />
                      )}
                    </Button>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.06] pt-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <button
                            type="button"
                            disabled={sending}
                            className="inline-flex h-8 max-w-[260px] items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 text-xs text-zinc-200 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                          />
                        }
                      >
                        {selectedAgent ? (
                          <Bot className="size-3.5 shrink-0 text-violet-300" />
                        ) : (
                          <Sparkles className="size-3.5 shrink-0 text-zinc-400" />
                        )}
                        <span className="truncate">
                          {selectedAgent
                            ? selectedAgent.name
                            : "General Assistant"}
                        </span>
                        <ChevronDown className="size-3.5 shrink-0 text-zinc-400" />
                      </DropdownMenuTrigger>

                      <DropdownMenuContent
                        align="start"
                        side="top"
                        sideOffset={8}
                        className={`w-64 ${menuContent}`}
                      >
                        <DropdownMenuItem
                          onClick={() => handleSelectAgent(null)}
                          className={`cursor-pointer justify-between gap-2 py-2 ${menuItem}`}
                        >
                          <span className="flex items-center gap-2">
                            <Sparkles className="size-4 text-zinc-400" />
                            <span>General Assistant</span>
                          </span>
                          {!selectedAgentId && (
                            <Check className="size-3.5 text-white" />
                          )}
                        </DropdownMenuItem>

                        <DropdownMenuSeparator className={menuSeparator} />

                        {agentsLoading ? (
                          <div className="flex items-center gap-2 px-2.5 py-2 text-xs text-zinc-500">
                            <Loader2 className="size-3.5 animate-spin" />
                            Loading agents...
                          </div>
                        ) : agents.length === 0 ? (
                          <div className="px-2.5 py-2 text-xs text-zinc-500">
                            No custom agents yet.
                          </div>
                        ) : (
                          agents.map((agent) => {
                            const isSelected = selectedAgentId === agent._id;
                            return (
                              <DropdownMenuItem
                                key={agent._id}
                                disabled={!agent.isActive}
                                onClick={() => handleSelectAgent(agent._id)}
                                className={`justify-between gap-2 py-2 ${
                                  agent.isActive
                                    ? `cursor-pointer ${menuItem}`
                                    : "cursor-not-allowed rounded-xl text-zinc-500 opacity-60"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <Bot className="size-4 shrink-0 text-zinc-400" />
                                  <span className="truncate">{agent.name}</span>
                                </span>

                                {!agent.isActive ? (
                                  <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-zinc-400">
                                    Paused
                                  </span>
                                ) : isSelected ? (
                                  <Check className="size-3.5 shrink-0 text-white" />
                                ) : null}
                              </DropdownMenuItem>
                            );
                          })
                        )}

                        <DropdownMenuSeparator className={menuSeparator} />

                        <DropdownMenuItem className={menuItem}>
                          <Link
                            href="/agents/newagents"
                            className="flex w-full items-center gap-2 py-1 text-xs"
                          >
                            <Plus className="size-3.5" />
                            Create New Agent
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <span className="pr-1.5 text-[11px] text-zinc-500">
                      {selectedAgent
                        ? `${selectedAgent.tools.length} ${
                            selectedAgent.tools.length === 1 ? "tool" : "tools"
                          }`
                        : "Default mode"}
                    </span>
                  </div>
                </form>

                <p className="mt-2.5 text-center text-[11px] text-zinc-500">
                  Press Enter to send · Shift + Enter for new line
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
