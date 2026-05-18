"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { BackHeader } from "../../components/AppHeader";
import { diagnosePatient, type DiagnosisResponse, type PossibleCondition } from "../api";

const LIKELIHOOD_COLOR: Record<string, string> = {
  LIKELY: "#F97316",
  POSSIBLE: "#8B5CF6",
  UNLIKELY: "#9CA3AF",
};

const LIKELIHOOD_BG: Record<string, string> = {
  LIKELY: "#FED7AA",
  POSSIBLE: "#EDE9FE",
  UNLIKELY: "#F3F4F6",
};

export default function ImageAnalysisPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [patientName, setPatientName] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleImageSelect = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setImagePreview(dataUrl);
      // Strip the data:...;base64, prefix
      setImageBase64(dataUrl.split(",")[1] ?? null);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageSelect(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) handleImageSelect(file);
  };

  const handleAnalyze = async () => {
    if (!imageBase64 || !patientName.trim()) return;
    setAnalyzing(true);
    setError(null);
    setResult(null);
    setStatusText("Initializing Vortex AI...");

    try {
      const stream = diagnosePatient({
        patient_name: patientName.trim(),
        symptoms: symptoms.trim() || "Visual skin inspection",
        image_base64: imageBase64,
      });

      for await (const event of stream) {
        const text =
          typeof event.data === "string"
            ? event.data
            : (event.data as Record<string, unknown>).message as string ??
              (event.data as Record<string, unknown>).content as string ??
              "";

        if (event.type === "thought" || event.type === "action") {
          setStatusText(text);
        }

        if (event.type === "result") {
          const data = event.data as Record<string, unknown>;
          setResult((data.result ?? data) as DiagnosisResponse);
          break;
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalyzing(false);
      setStatusText("");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <BackHeader title="Image Analysis" />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8 gap-4">
        <div className="mt-4" />

        {/* Image upload area */}
        {!result && (
          <>
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className={`relative rounded-2xl overflow-hidden border-2 cursor-pointer transition-colors duration-300 ${
                imagePreview
                  ? analyzing ? "border-severe" : "border-success"
                  : "border-dashed border-border hover:border-primary"
              }`}
            >
              {imagePreview ? (
                <div className="relative">
                  <img src={imagePreview} alt="Selected" className="w-full h-52 object-cover" />
                  {analyzing && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    </div>
                  )}
                  {/* Corner brackets */}
                  {["top-2 left-2 border-t-2 border-l-2 rounded-tl",
                    "top-2 right-2 border-t-2 border-r-2 rounded-tr",
                    "bottom-2 left-2 border-b-2 border-l-2 rounded-bl",
                    "bottom-2 right-2 border-b-2 border-r-2 rounded-br"
                  ].map((cls, i) => (
                    <div key={i} className={`absolute w-6 h-6 ${cls} transition-colors duration-700 ${analyzing ? "border-severe" : "border-success"}`} />
                  ))}
                </div>
              ) : (
                <div className="w-full h-40 flex flex-col items-center justify-center gap-2 text-text-label">
                  <span className="text-3xl">🖼️</span>
                  <p className="text-sm font-medium">Tap to select or drop an image</p>
                  <p className="text-xs text-text-muted">JPG, PNG, WEBP</p>
                </div>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Form fields */}
            <div className="flex flex-col gap-3">
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Patient name *"
                className="w-full h-11 bg-surface border border-border rounded-xl px-4 text-sm font-medium text-slate-700 placeholder:text-slate-400 outline-none focus:border-primary transition-colors"
              />
              <input
                type="text"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Describe symptoms (optional)"
                className="w-full h-11 bg-surface border border-border rounded-xl px-4 text-sm font-medium text-slate-700 placeholder:text-slate-400 outline-none focus:border-primary transition-colors"
              />
            </div>

            {/* Status */}
            {analyzing && (
              <div className="flex flex-col items-center gap-1">
                <p className="text-sm font-medium text-text-label animate-pulse">{statusText || "Analyzing..."}</p>
                <div className="flex gap-2">
                  {[0, 1, 2].map((d) => (
                    <div key={d} className="w-2 h-2 rounded-full bg-nav-blue animate-bounce" style={{ animationDelay: `${d * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="bg-severe-bg border border-severe/20 rounded-xl px-4 py-3 text-sm text-severe">
                {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={!imageBase64 || !patientName.trim() || analyzing}
              className="w-full py-3.5 rounded-2xl bg-btn-blue text-white text-sm font-semibold hover:bg-nav-blue transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {analyzing ? "Analyzing..." : "Analyze Image"}
            </button>
          </>
        )}

        {/* Results */}
        {result && (
          <div className="flex flex-col gap-4 animate-in fade-in duration-500">
            {imagePreview && (
              <div className="rounded-2xl overflow-hidden border-2 border-success">
                <img src={imagePreview} alt="Analyzed" className="w-full h-40 object-cover" />
              </div>
            )}

            <div className="flex items-center justify-center gap-2 text-success text-sm font-medium">
              <span>✓</span> Analysis complete
            </div>

            {/* Possible Conditions */}
            <div className="bg-surface rounded-2xl border border-border shadow-sm p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">🩺</span>
                <p className="text-sm font-bold text-text-chip">Possible Conditions</p>
              </div>
              <div className="flex flex-col gap-3">
                {result.possible_conditions?.map((c: PossibleCondition, i: number) => (
                  <div key={c.name}>
                    {i > 0 && <div className="h-px bg-border mb-3" />}
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                        style={{ background: LIKELIHOOD_BG[c.likelihood] ?? "#F3F4F6", color: LIKELIHOOD_COLOR[c.likelihood] ?? "#9CA3AF" }}
                      >
                        {Math.round(c.probability * 100)}%
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-primary text-sm">{c.name}</p>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded" style={{ background: LIKELIHOOD_BG[c.likelihood], color: LIKELIHOOD_COLOR[c.likelihood] }}>
                            {c.likelihood}
                          </span>
                        </div>
                        <p className="text-xs text-text-label mt-0.5 line-clamp-2">{c.context_note}</p>
                        <div className="mt-1.5 w-full h-1.5 bg-border rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${c.probability * 100}%`, background: LIKELIHOOD_COLOR[c.likelihood] }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommendations */}
            {result.recommendations?.length > 0 && (
              <div className="bg-steps-bg rounded-2xl border border-border shadow-sm p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-lg">📋</span>
                  <p className="text-sm font-bold text-text-strong">Suggested Care</p>
                </div>
                <ul className="flex flex-col gap-2">
                  {result.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-text-body">
                      <span className="w-1.5 h-1.5 rounded-full bg-nav-blue mt-1.5 shrink-0" />
                      <span><span className="font-semibold">{rec.title}:</span> {rec.description}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bg-warning-bg border border-accent/20 rounded-2xl px-4 py-3 flex items-start gap-3">
              <span className="text-accent text-base shrink-0">🛡️</span>
              <p className="text-xs text-warning-text leading-relaxed">
                <span className="font-bold">Note:</span> Image AI is assistive only. Always confirm findings with a qualified clinician.
              </p>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => { setResult(null); setImagePreview(null); setImageBase64(null); }}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-nav-blue text-nav-blue text-sm font-semibold hover:bg-possible-bg transition-colors"
              >
                <span>🔄</span> New Analysis
              </button>
              <button
                onClick={() => router.push("/home")}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-btn-blue text-white text-sm font-semibold hover:bg-nav-blue transition-colors"
              >
                <span>🏠</span> Back to Home
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
