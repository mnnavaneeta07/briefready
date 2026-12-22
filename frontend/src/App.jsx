import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  Download,
  Loader2,
  FileText,
} from "lucide-react";
import { SAMPLE_REQUESTS, MOCK_RESPONSE } from "./mockData";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
// Set to false once Varishkaa's backend is running!
const USE_MOCK = false;

export default function App() {
  const [rawText, setRawText] = useState("");
  const [result, setResult] = useState(null);
  const [briefText, setBriefText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleAnalyze() {
    if (!rawText.trim()) {
      setError("Please paste a client request or choose a sample first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      let data;
      if (USE_MOCK) {
        await new Promise((r) => setTimeout(r, 700));
        data = MOCK_RESPONSE;
      } else {
        const res = await fetch(`${API_URL}/analyze`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ raw_text: rawText }),
        });
        if (!res.ok) throw new Error("Server returned an error");
        data = await res.json();
      }
      setResult(data);
      setBriefText(data.brief_markdown || "");
    } catch {
      setError(
        "Could not reach the analysis server. Please check if the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(briefText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownload() {
    const blob = new Blob([briefText], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "briefready-output.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case "Confirmed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed
          </span>
        );
      case "Unclear":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5" /> Unclear
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800">
            <XCircle className="h-3.5 w-3.5" /> Missing
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">BriefReady</h1>
              <p className="text-xs text-slate-500">
                Evidence-Verified Client Brief Assistant
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {USE_MOCK ? "Demo Mode (Mock Data)" : "Live API Connected"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {/* Input Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-semibold text-slate-800">
              Paste raw client message or email
            </label>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.label}
                  onClick={() => {
                    setRawText(sample.text);
                    setError("");
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Example: Build a modern e-commerce website quickly. Users should be able to browse products and buy them..."
            className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />

          {error && (
            <p className="mt-2 text-sm text-rose-600">{error}</p>
          )}

          <div className="mt-4 flex justify-end">
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Brief
                </>
              )}
            </button>
          </div>
        </section>

        {/* Results */}
        {result && (
          <div className="space-y-6">
            {/* Conflicts Banner */}
            {result.conflicts?.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900">
                  <AlertTriangle className="h-4 w-4" /> Potential Conflicts Detected
                </h2>
                <ul className="list-inside list-disc space-y-1 text-sm text-amber-800">
                  {result.conflicts.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Requirements Table */}
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="text-base font-semibold">Extracted Requirements & Evidence</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Requirement</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Source Evidence</th>
                      <th className="px-6 py-3">Risk / Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {result.requirements.map((req, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-6 py-4 font-medium text-slate-900">{req.item}</td>
                        <td className="px-6 py-4">{getStatusBadge(req.status)}</td>
                        <td className="px-6 py-4">
                          {req.evidence_quote ? (
                            <div className="flex items-start gap-1.5 text-slate-600">
                              {req.evidence_verified && (
                                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                              )}
                              <span className="italic">"{req.evidence_quote}"</span>
                            </div>
                          ) : (
                            <span className="text-slate-400">No quote found</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-slate-600">
                          {req.risk_note || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Questions + Editable Brief Grid */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Clarification Questions */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-base font-semibold">
                  Prioritized Clarification Questions
                </h2>
                <ul className="space-y-3">
                  {result.questions.map((q, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm"
                    >
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${
                          q.priority === "High"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-indigo-100 text-indigo-700"
                        }`}
                      >
                        {q.priority}
                      </span>
                      <span className="text-slate-800">{q.question}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Editable Brief */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold">Editable Project Brief</h2>
                  <div className="flex gap-2">
                    <button
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleDownload}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" /> .md
                    </button>
                  </div>
                </div>
                <textarea
                  rows={10}
                  value={briefText}
                  onChange={(e) => setBriefText(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
