import {
  Bot,
  Check,
  Copy,
  Eraser,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minus,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  "Explain the methodology step by step",
  "Summarise the results in simple language",
  "Generate 5 viva questions with answers",
  "What are the limitations of this work?",
  "Make flashcards for the key concepts",
  "Suggest future research directions",
];

const uid = () => Math.random().toString(36).slice(2);

export function MithraAssistant({
  paperTitle,
  paperText,
}: {
  paperTitle: string;
  paperText: string;
}) {
  const [open, setOpen] = useState(false);
  const [expandedWindow, setExpandedWindow] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, streaming]);

  useEffect(() => {
    if (open && !streaming) inputRef.current?.focus();
  }, [open, streaming]);

  const send = useCallback(
    async (text: string) => {
      const question = text.trim();
      if (!question || streaming) return;

      setError(null);
      setInput("");
      const userMessage: Message = { id: uid(), role: "user", content: question };
      const assistantId = uid();
      const history = [...messages, userMessage];
      setMessages([...history, { id: assistantId, role: "assistant", content: "" }]);
      setStreaming(true);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paperTitle,
            paperText,
            messages: history.map((m) => ({ role: m.role, content: m.content })),
          }),
        });

        if (!response.ok || !response.body) {
          throw new Error(await response.text().catch(() => "Mithra is unavailable."));
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let answer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (!payload || payload === "[DONE]") continue;
            try {
              const json = JSON.parse(payload);
              const delta = json?.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta) {
                answer += delta;
                setMessages((prev) =>
                  prev.map((m) => (m.id === assistantId ? { ...m, content: answer } : m)),
                );
              }
            } catch {
              /* partial frame — wait for more bytes */
            }
          }
        }

        if (!answer) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: "I couldn't produce an answer. Please try again." }
                : m,
            ),
          );
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
      } finally {
        setStreaming(false);
      }
    },
    [messages, paperText, paperTitle, streaming],
  );

  /* ------------------------- voice input ------------------------- */
  const toggleMic = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice input isn't supported in this browser.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? "";
      setInput((prev) => `${prev} ${transcript}`.trim());
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  /* ------------------------- text to speech ------------------------- */
  const speak = (message: Message) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    if (speakingId === message.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      message.content.replace(/[#*`_>|-]/g, " "),
    );
    utterance.onend = () => setSpeakingId(null);
    window.speechSynthesis.speak(utterance);
    setSpeakingId(message.id);
  };

  const copy = async (message: Message) => {
    await navigator.clipboard.writeText(message.content);
    setCopiedId(message.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Mithra, your AI research assistant"
        className="no-print fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-full bg-brand-gradient px-5 py-4 text-primary-foreground shadow-glow transition-transform hover:scale-105"
      >
        <span className="relative flex size-6 items-center justify-center">
          <span className="absolute inline-flex size-6 rounded-full bg-primary-foreground/40 animate-pulse-ring" />
          <Bot className="size-5" />
        </span>
        <span className="hidden text-sm font-semibold sm:inline">Ask Mithra</span>
      </button>
    );
  }

  return (
    <div
      className={`no-print fixed bottom-4 right-4 z-50 flex flex-col overflow-hidden rounded-3xl border border-glass-border glass-panel shadow-glow transition-all ${
        expandedWindow
          ? "left-4 top-4 sm:left-auto sm:w-[min(760px,calc(100vw-2rem))]"
          : "w-[min(420px,calc(100vw-2rem))] h-[min(640px,calc(100vh-2rem))]"
      }`}
    >
      <header className="flex items-center gap-3 border-b border-border bg-brand-gradient px-4 py-3 text-primary-foreground">
        <div className="flex size-9 items-center justify-center rounded-full bg-primary-foreground/15">
          <Sparkles className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-semibold">Mithra</p>
          <p className="truncate text-[11px] opacity-80">
            Research mentor · {paperTitle}
          </p>
        </div>
        <button
          onClick={() => setMessages([])}
          aria-label="Clear chat"
          className="rounded-full p-1.5 hover:bg-primary-foreground/15"
        >
          <Eraser className="size-4" />
        </button>
        <button
          onClick={() => setExpandedWindow((v) => !v)}
          aria-label={expandedWindow ? "Restore chat size" : "Maximise chat"}
          className="rounded-full p-1.5 hover:bg-primary-foreground/15"
        >
          {expandedWindow ? <Minus className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
        <button
          onClick={() => setOpen(false)}
          aria-label="Minimise Mithra"
          className="rounded-full p-1.5 hover:bg-primary-foreground/15"
        >
          <X className="size-4" />
        </button>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 scrollbar-slim">
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4">
              <p className="text-sm">
                Hi, I'm <strong>Mithra</strong>. I've read this paper and I'm ready to
                explain, quiz or summarise anything in it — with page citations. If the
                answer isn't in the paper, I'll say so and point you to trusted academic
                sources.
              </p>
            </div>
            <div className="grid gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-xl border border-border bg-card px-3 py-2 text-left text-xs transition-colors hover:border-primary hover:bg-primary-soft"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={message.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <div
              className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm ${
                message.role === "user"
                  ? "bg-brand-gradient text-primary-foreground"
                  : "border border-border bg-card"
              }`}
            >
              {message.role === "assistant" ? (
                message.content ? (
                  <>
                    <div className="prose-mithra space-y-2 text-sm leading-relaxed [&_a]:text-primary [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_h2]:font-display [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:font-display [&_h3]:text-sm [&_li]:ml-4 [&_li]:list-disc [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-muted [&_pre]:p-3 [&_strong]:font-semibold [&_table]:w-full [&_table]:text-xs [&_td]:border [&_td]:border-border [&_td]:p-1 [&_th]:border [&_th]:border-border [&_th]:p-1">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    </div>
                    <div className="mt-2 flex gap-1">
                      <button
                        onClick={() => copy(message)}
                        aria-label="Copy answer"
                        className="rounded-md p-1 text-muted-foreground hover:text-foreground"
                      >
                        {copiedId === message.id ? (
                          <Check className="size-3.5" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </button>
                      <button
                        onClick={() => speak(message)}
                        aria-label="Read answer aloud"
                        className="rounded-md p-1 text-muted-foreground hover:text-foreground"
                      >
                        {speakingId === message.id ? (
                          <VolumeX className="size-3.5" />
                        ) : (
                          <Volume2 className="size-3.5" />
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <TypingDots />
                )
              ) : (
                message.content
              )}
            </div>
          </div>
        ))}

        {error && (
          <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="border-t border-border p-3"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-border bg-card p-2">
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            placeholder="Ask Mithra about this paper…"
            aria-label="Message Mithra"
            className="max-h-32 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleMic}
            aria-label={listening ? "Stop voice input" : "Start voice input"}
          >
            {listening ? (
              <MicOff className="size-4 text-destructive" />
            ) : (
              <Mic className="size-4" />
            )}
          </Button>
          <Button type="submit" size="icon" disabled={streaming || !input.trim()}>
            {streaming ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 animate-bounce rounded-full bg-primary"
          style={{ animationDelay: `${i * 120}ms` }}
        />
      ))}
    </span>
  );
}
