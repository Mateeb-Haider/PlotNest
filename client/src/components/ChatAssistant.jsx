import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaPaperPlane, FaRobot, FaTimes, FaTrash } from "react-icons/fa";
import { api, formatPrice } from "../lib/api";

const STORAGE_KEY = "plotnest:chat";
const GREETING = {
  role: "assistant",
  content:
    "Hi, I'm Nesty, PlotNest's assistant. Tell me what you're looking for, like \"a furnished 2-bed to rent in Lahore under $1,500\".",
};
const SUGGESTIONS = [
  "Cheapest rentals in Islamabad",
  "3 bedroom house to buy with parking",
  "Furnished places on offer",
  "How do I list my property?",
];

const loadHistory = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    return Array.isArray(saved) && saved.length ? saved : [GREETING];
  } catch {
    return [GREETING];
  }
};

const ChatAssistant = () => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadHistory);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // other parts of the page can open the assistant with window.dispatchEvent(new Event("plotnest:open-chat"))
  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener("plotnest:open-chat", openChat);
    return () => window.removeEventListener("plotnest:open-chat", openChat);
  }, []);

  const send = async (text) => {
    const content = text.trim();
    if (!content || sending) return;
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setSending(true);
    try {
      const data = await api("/api/ai/chat", {
        method: "POST",
        body: {
          messages: next
            .filter((m) => m !== GREETING)
            .map(({ role, content }) => ({ role, content })),
        },
      });
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.reply, listings: data.listings?.slice(0, 3), ai: data.ai },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `Sorry, something went wrong: ${err.message}`, error: true },
      ]);
    } finally {
      setSending(false);
    }
  };

  const reset = () => setMessages([GREETING]);

  return (
    <>
      {open && (
        <div
          className="pop-in fixed bottom-24 right-4 sm:right-6 z-[60] flex h-[560px] max-h-[calc(100vh-8rem)] w-[calc(100%-2rem)] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.18)] sm:w-[380px]"
          role="dialog"
          aria-label="PlotNest assistant"
        >
          <div className="flex items-center gap-3 border-b border-neutral-200 px-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700">
              <FaRobot />
            </div>
            <div className="flex-1">
              <p className="text-[15px] font-semibold leading-tight">Ask Nesty</p>
              <p className="text-xs text-neutral-500">Searches live PlotNest listings</p>
            </div>
            <button onClick={reset} className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-ink" aria-label="Clear conversation" title="Clear conversation">
              <FaTrash className="text-xs" />
            </button>
            <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-ink" aria-label="Close assistant">
              <FaTimes />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className="max-w-[85%] space-y-2">
                  <div
                    className={`whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${
                      m.role === "user"
                        ? "rounded-br-sm bg-ink text-white"
                        : m.error
                          ? "rounded-bl-sm bg-red-50 text-red-700"
                          : "rounded-bl-sm bg-neutral-100 text-ink"
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.listings?.map((l) => (
                    <Link
                      key={l._id}
                      to={`/listing/${l._id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 rounded-lg border border-neutral-200 p-2 transition-colors hover:border-ink"
                    >
                      <img src={l.imageUrls?.[0]} alt="" className="h-12 w-14 rounded-md object-cover" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold">
                          {formatPrice(l)}
                          {l.type === "rent" && <span className="font-normal text-neutral-500">/mo</span>}
                        </p>
                        <p className="truncate text-xs text-neutral-600">
                          {l.bedrooms} bd · {l.address}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="flex gap-1 rounded-2xl rounded-bl-sm bg-neutral-100 px-4 py-3.5">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-neutral-500" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-neutral-500" />
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-neutral-500" />
                </div>
              </div>
            )}
            {messages.length === 1 && !sending && (
              <div className="space-y-1.5 pt-1">
                <p className="eyebrow">Try asking</p>
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="block w-full rounded-lg border border-neutral-200 px-3 py-2 text-left text-sm text-ink hover:border-ink"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-center gap-2 border-t border-neutral-200 p-3"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              placeholder="Ask about homes, prices, areas…"
              aria-label="Message the assistant"
              className="input h-10 flex-1 text-sm"
            />
            <button
              disabled={sending || !input.trim()}
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-700 text-white hover:bg-brand-800 disabled:opacity-40"
              aria-label="Send"
            >
              <FaPaperPlane className="text-sm" />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close assistant" : "Open AI assistant"}
        className="fixed bottom-6 right-4 z-[60] inline-flex h-12 items-center gap-2 rounded-full bg-ink pl-4 pr-5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(0,0,0,0.25)] hover:bg-black sm:right-6"
      >
        {open ? <FaTimes /> : <FaRobot />}
        <span>{open ? "Close" : "Ask Nesty"}</span>
      </button>
    </>
  );
};

export default ChatAssistant;
