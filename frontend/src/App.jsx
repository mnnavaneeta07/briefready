import { useState, useEffect } from "react";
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
  Mail,
  Printer,
  History,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { SAMPLE_REQUESTS, MOCK_RESPONSE } from "./mockData";
import {
  wakeServer,
  analyzeBrief,
  reanalyzeBrief,
  fetchBriefs,
  fetchBriefById,
  deleteBrief,
} from "./api";

// Set to false so every request hits the live FastAPI backend
const USE_MOCK = false;

export default function App() {
  const [rawText, setRawText] = useState("");
  const [clientReplies, setClientReplies] = useState("");
  const [result, setResult] = useState(null);
  const [briefText, setBriefText] = useState("");
  const [briefId, setBriefId] = useState(null);
  const [version, setVersion] = useState(1);

  const [history, setHistory] = useState([]);
  const [serverReady, setServerReady] = useState(false);
  const [progressStep, setProgressStep] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Silent background /health warm-up ping + load saved briefs
  useEffect(() => {
    if (!USE_MOCK) {
      wakeServer().then(setServerReady);
      fetchBriefs().then(setHistory);
    } else {
      setServerReady(true);
    }
  }, []);

  const runProgressStages = () => {
    const steps = [
      "Waking server...",
      "Extracting requirements...",
      "Verifying evidence against source text...",
      "Generating brief...",
    ];
    let i = 0;
    setProgressStep(steps[0]);
    const timer = setInterval(() => {
      i += 1;
      if (i < steps.length) setProgressStep(steps[i]);
    }, 1800);
    return () => clearInterval(timer);
  };

  async function handleAnalyze() {
    if (loading) return;
    if (!rawText.trim()) {
      setError("Please paste a client request or choose a sample first.");
      return;
    }

    setLoading(true);
    setError("");
    const stopTimer = runProgressStages();

    try {
      let data;
      if (USE_MOCK) {
        await new Promise((r) => setTimeout(r, 700));
        data = MOCK_RESPONSE;
      } else {
        data = await analyzeBrief(rawText.trim());
      }
      setResult(data);
      setBriefText(data.brief_markdown || "");
      setBriefId(data.brief_id || data.id || null);
      setVersion(data.version || 1);
      setClientReplies("");
      if (!USE_MOCK) fetchBriefs().then(setHistory);
    } catch (err) {
      setError(
        typeof err?.message === "string" && err.message !== "[object Object]"
          ? err.message
          : "Could not reach the analysis server. Please check if the backend is running."
      );
    } finally {
      stopTimer();
      setProgressStep("");
      setLoading(false);
    }
  }

  // Clarification loop re-analysis (v1 -> v2)
  async function handleReanalyze() {
    if (loading) return;
    if (!clientReplies.trim()) {
      setError("Please paste the client's replies before re-analyzing.");
      return;
    }

    setLoading(true);
    setError("");
    const stopTimer = runProgressStages();

    try {
      let data;
      if (USE_MOCK) {
        await new Promise((r) => setTimeout(r, 700));
        data = { ...MOCK_RESPONSE, version: version + 1 };
      } else {
        data = await reanalyzeBrief({
          briefId,
          originalText: rawText,
          clientReplies: clientReplies.trim(),
          version,
        });
      }
      setResult(data);
      setBriefText(data.brief_markdown || "");
      setBriefId(data.brief_id || data.id || briefId);
      setVersion(data.version || version + 1);
      setClientReplies("");
      if (!USE_MOCK) fetchBriefs().then(setHistory);
    } catch (err) {
      setError(
        typeof err?.message === "string" && err.message !== "[object Object]"
          ? err.message
          : "Failed to re-analyze with client replies. Please try again."
      );
    } finally {
      stopTimer();
      setProgressStep("");
      setLoading(false);
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(briefText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleCopyEmailDraft() {
    const questions = (result?.questions || [])
      .map((q, idx) => `${idx + 1}. [${q.priority}] ${q.question}`)
      .join("\n");
    const email = `Subject: Quick clarification before we finalize project scope\n\nHi,\n\nThanks for sharing the requirements. To make sure we build exactly what you need, could you clarify a few points?\n\n${questions}\n\nBest regards,\nBriefReady Team`;
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2500);
  }

  function handleDownload() {
    const blob = new Blob([briefText], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-v${version}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportPDF() {
    window.print();
  }
  async function handleSelectBrief(item) {
    const id = item.id || item.brief_id;
    setError("");
    try {
      const full = await fetchBriefById(id);
      const analysis =
        full.latest_analysis ||
        full.analysis ||
        full.result ||
        full.versions?.[full.versions.length - 1]?.analysis ||
        full;

      setRawText(
        full.original_brief ||
          full.raw_text ||
          full.original_text ||
          item.raw_text ||
          ""
      );
      setResult({
        ...analysis,
        requirements: analysis.requirements || [],
        conflicts: analysis.conflicts || [],
        questions: analysis.questions || [],
      });
      setBriefText(analysis.brief_markdown || full.brief_markdown || "");
      setBriefId(analysis.brief_id || full.id || id);
      setVersion(
        analysis.version || full.latest_version || item.version || 1
      );
      setClientReplies("");
    } catch (err) {
      setError(err?.message || "Could not load that saved brief.");
    }
  }
  

  async function handleDeleteHistory(id) {
    const ok = await deleteBrief(id);
    if (ok) {
      setHistory((prev) => prev.filter((item) => item.id !== id));
    }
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
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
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
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                serverReady
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  serverReady ? "bg-emerald-500" : "bg-amber-400 animate-pulse"
                }`}
              />
              {USE_MOCK
                ? "Demo Mode"
                : serverReady
                ? "Live API Connected"
                : "Waking Server..."}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-8 lg:grid-cols-[1fr_280px]">
        {/* Main Workspace */}
        <div className="space-y-6">
          {/* Input Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm print:hidden">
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

            {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                {loading ? progressStep : ""}
              </span>
              <button
                onClick={handleAnalyze}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {progressStep || "Verifying..."}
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
              {/* Print Header */}
              <div className="hidden print:block">
                <h1 className="text-2xl font-bold">BriefReady Project Brief (v{version})</h1>
                <p className="text-xs text-slate-500">
                  Generated by BriefReady — Evidence-Verified Client Brief Assistant
                </p>
              </div>

              {/* Conflicts Banner */}
              {result.conflicts?.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4" /> Potential Conflicts Detected
                  </h2>
                  <ul className="list-inside list-disc space-y-1 text-sm text-amber-800">
                    {(result.conflicts || []).map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Requirements Table */}
              <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                  <h2 className="text-base font-semibold">
                    Extracted Requirements & Evidence
                  </h2>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                    v{version}
                  </span>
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
                      {(result.requirements || []).map((req, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="px-6 py-4 font-medium text-slate-900">
                            {req.item}
                          </td>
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

              {/* Questions + Clarification Loop + Editable Brief */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Clarification Questions + Reply Box */}
                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold">
                      Prioritized Clarification Questions
                    </h2>
                    <button
                      onClick={handleCopyEmailDraft}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 print:hidden"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" /> Email Copied
                        </>
                      ) : (
                        <>
                          <Mail className="h-3.5 w-3.5" /> Copy Email Draft
                        </>
                      )}
                    </button>
                  </div>

                  <ul className="space-y-3">
                    {(result.questions || []).map((q, idx) => (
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

                  {/* Clarification Loop */}
                  <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4 print:hidden">
                    <div className="mb-2 flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-800">
                        Paste Client&apos;s Replies to Resolve Questions
                      </label>
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                        v{version} → v{version + 1}
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={clientReplies}
                      onChange={(e) => setClientReplies(e.target.value)}
                      placeholder="Paste the client's answers here..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      onClick={handleReanalyze}
                      disabled={loading || !clientReplies.trim()}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                      {loading ? progressStep || "Updating..." : "Re-Analyze & Update Brief"}
                    </button>
                  </div>
                </section>

                {/* Editable Brief + Multi-Format Exports */}
                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-semibold">Editable Project Brief</h2>
                    <div className="flex flex-wrap gap-2 print:hidden">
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
                      <button
                        onClick={handleExportPDF}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                      >
                        <Printer className="h-3.5 w-3.5" /> PDF
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={14}
                    value={briefText}
                    onChange={(e) => setBriefText(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </section>
              </div>
            </div>
          )}
        </div>

        {/* Saved Briefs History Sidebar */}
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
            <History className="h-4 w-4 text-indigo-600" />
            Saved Briefs ({history.length})
          </h2>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">
              Analyzed briefs will be saved here once the backend history endpoint is active.
            </p>
          ) : (
            <ul className="space-y-2">
              {history.map((item) => (
                <li
                  key={item.id || item.brief_id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5 text-xs hover:bg-slate-50"
                >
                  <button
                    onClick={() => handleSelectBrief(item)}
                    className="truncate text-left font-medium text-slate-700 hover:text-indigo-600"
                  >
                    v{item.version || item.latest_version || 1} —{" "}
                    {(
                      item.raw_text ||
                      item.title ||
                      item.summary ||
                      item.preview ||
                      "Saved brief"
                    ).slice(0, 26)}
                    ...
                  </button>
                  <button
                    onClick={() => handleDeleteHistory(item.id || item.brief_id)}
                    title="Delete brief"
                    className="shrink-0 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </main>
    </div>
  );
}
