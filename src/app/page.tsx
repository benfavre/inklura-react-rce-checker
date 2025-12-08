"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

type Confidence = "high" | "medium" | "low";

type ScanEvidence = {
  endpoint: string;
  status: number | null;
  durationMs: number | null;
  headers: Record<string, string>;
  bodySnippet?: string;
};

type ScanResponse = {
  target: string;
  vulnerable: boolean;
  confidence: Confidence;
  reason: string;
  evidence?: ScanEvidence;
  error?: string;
};

const ACCENT_BADGE: Record<Confidence, string> = {
  high: "bg-[color:var(--color-brand-blue)] text-[color:var(--color-pure-white)]",
  medium:
    "bg-[color:var(--color-ui-blue)] text-[color:var(--color-pure-white)]",
  low: "bg-[#e0e7ff] text-[color:var(--color-ink-black)]",
};

const CONFIDENCE_LABEL: Record<Confidence, string> = {
  high: "haute",
  medium: "moyenne",
  low: "faible",
};

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className={className}
    >
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 2v2.5M12 19.5V22M4.5 4.5l1.8 1.8M17.7 17.7l1.8 1.8M2 12h2.5M19.5 12H22M4.5 19.5l1.8-1.8M17.7 6.3l1.8-1.8" />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className={className}
    >
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 7 7 0 1 0 20.5 14.5Z" />
    </svg>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(prefersDark ? "dark" : "light");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("theme-dark", theme === "dark");
    root.classList.toggle("theme-light", theme === "light");
  }, [theme]);

  const logoSrc = theme === "dark" ? "/inklura-dark.svg" : "/inklura.svg";
  const isDark = theme === "dark";

  const statusLabel = useMemo(() => {
    if (!result) return null;
    if (result.vulnerable) return "⚠️ Vulnérabilité détectée";
    return "Pas de signature critique détectée";
  }, [result]);

  const badgeTone = useMemo(() => {
    if (!result) return "";
    if (result.vulnerable) return "bg-[#b91c1c] text-white shadow-sm";
    return "bg-[#d1fae5] text-[#065f46]";
  }, [result]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const json = (await res.json()) as ScanResponse;

      if (!res.ok) {
        setError(json.error || "Impossible d'exécuter le scan.");
      } else {
        setResult(json);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur réseau inattendue.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[color:var(--color-background)] text-[color:var(--color-text-primary)]">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col gap-10 px-6 py-12 lg:px-10">
        <header className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Image
                src={logoSrc}
                alt="Inklura"
                width={160}
                height={52}
                priority
              />
              <div className="accent-dot" />
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label={`Basculer en mode ${isDark ? "clair" : "sombre"}`}
              onClick={() =>
                setTheme((prev) => (prev === "dark" ? "light" : "dark"))
              }
              className="group relative flex items-center gap-3 rounded-[18px] transition hover:translate-y-[-1px] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-brand-blue)]"
            >
           
              <div className="relative flex items-center gap-2 rounded-full border border-[color:var(--color-border-subtle)] bg-[color:var(--color-surface)] px-1 py-1 shadow-sm transition">
               
                <div
                  className={`relative h-9 w-16 rounded-full transition ${
                    isDark
                      ? "bg-[color:var(--color-brand-blue)]/20"
                      : "bg-[color:var(--color-border-subtle)]"
                  }`}
                >
                  <div
                    className={`absolute inset-y-1 left-1 flex w-7 items-center justify-center rounded-full border text-[color:var(--color-text-primary)] shadow-sm transition duration-200 ${
                      isDark
                        ? "translate-x-6 border-[color:var(--color-brand-blue)] bg-[color:var(--color-brand-blue)] text-[color:var(--color-pure-white)]"
                        : "translate-x-0 border-[color:var(--color-border-subtle)] bg-[color:var(--color-pure-white)]"
                    }`}
                  >
                    {isDark ? (
                      <MoonIcon className="h-4 w-4" />
                    ) : (
                      <SunIcon className="h-4 w-4" />
                    )}
                  </div>
                </div>
              </div>
            </button>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm font-medium text-[color:var(--color-muted)]">
              Inklura · Tout votre business, dans une seule super-app.
            </p>
          </div>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight">
            Scanner React2Shell (CVE-2025-55182)
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-[color:var(--color-muted)]">
            Scan actif, sans exploitation, pour vérifier si une URL Next.js /
            React est exposée. Résultats en direct, avec contexte et
            recommandations.
          </p>
        </header>

        <main className="grid gap-6 lg:grid-cols-[1.1fr,0.9fr]">
          <section className="glass-card bg-[color:var(--color-surface)] p-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-[#6b7280]">
                    Entrée
                  </p>
                  <h2 className="text-2xl font-bold leading-snug">
                    URL à scanner
                  </h2>
                </div>
                <span className="pill bg-[color:var(--color-ui-blue)] px-3 py-1 text-sm font-semibold text-[color:var(--color-pure-white)]">
                  Actif / PoC sûr
                </span>
              </div>
              <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
                <label className="text-sm font-medium text-[color:var(--color-text-primary)]">
                  Coller une URL Next.js / React (http ou https)
                </label>
                <input
                  type="url"
                  placeholder="https://exemple.com"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full rounded-[16px] border border-[color:var(--color-border-subtle)] bg-[color:var(--color-surface)] px-4 py-3 text-base shadow-sm outline-none transition focus:border-[color:var(--color-brand-blue)] focus:ring-2 focus:ring-[color:var(--color-brand-blue)]/25"
                />
                <div className="flex flex-col gap-2 text-sm text-[color:var(--color-muted)]">
                  <p>
                    Nous envoyons un payload RSC malformé (sans effet) vers les
                    endpoints Flight connus pour détecter la signature
                    React2Shell.
                  </p>
                  <p>Pas d&apos;écriture de données. Timeout 10 s.</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="pill flex items-center justify-center gap-2 bg-[color:var(--color-brand-blue)] px-4 py-3 text-base font-semibold text-[color:var(--color-pure-white)] shadow-md transition hover:translate-y-[-1px] hover:shadow-lg disabled:translate-y-0 disabled:opacity-60"
                  >
                    {loading ? "Scan en cours..." : "Lancer le scan"}
                  </button>
                  {result && (
                    <span
                      className={`pill px-3 py-2 text-sm font-semibold ${badgeTone}`}
                    >
                      {statusLabel}
                    </span>
                  )}
                </div>
                {error && (
                  <div className="rounded-[16px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                    {error}
                  </div>
                )}
              </form>
            </div>
          </section>

          <section className="glass-card flex flex-col gap-4 bg-[color:var(--color-surface)] p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-[color:var(--color-muted)]">
                  Résultat
                </p>
                <h2 className="text-2xl font-bold leading-snug">
                  Statut & risques
                </h2>
              </div>
              <div className="accent-dot" />
            </div>
            {!result && !error && (
              <p className="text-sm leading-relaxed text-[color:var(--color-muted)]">
                Lancez un scan pour obtenir le verdict, la confiance et les
                métadonnées (code HTTP, durée, headers clés, endpoint testé).
              </p>
            )}
            {result && (
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-semibold text-[color:var(--color-muted)]">
                      Verdict
                    </p>
                    <p className="text-lg font-bold">
                      {result.vulnerable
                        ? "Vulnérable"
                        : "Pas de signature critique détectée"}
                    </p>
                    <p className="text-sm text-[color:var(--color-muted)]">
                      {result.reason}
                    </p>
                  </div>
                  <span
                    className={`pill px-3 py-1 text-xs font-semibold ${badgeTone}`}
                  >
                    Confiance {CONFIDENCE_LABEL[result.confidence]}
                  </span>
                </div>

                {result.vulnerable && (
                  <div className="rounded-[16px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                    <p className="font-semibold">Remédiation prioritaire</p>
                    <ul className="list-disc space-y-1 pl-5">
                      <li>Mettre à jour React/Next vers une version corrigée.</li>
                      <li>Rebuild et purger le CDN / cache edge.</li>
                      <li>Isoler ou arrêter temporairement les instances vulnérables.</li>
                      <li>Révoquer secrets et sessions si exposition potentielle.</li>
                      <li>Surveiller les journaux pour détection d’exploitation.</li>
                    </ul>
                  </div>
                )}

                {result.evidence && (
                  <div className="grid gap-3 rounded-[16px] border border-[color:var(--color-border-subtle)] bg-[color:var(--color-surface)] p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[color:var(--color-text-primary)]">
                        Endpoint testé
                      </span>
                      <span className="pill bg-[color:var(--color-surface)] px-3 py-1 font-medium text-[color:var(--color-text-primary)] shadow-sm">
                        {result.evidence.endpoint}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs uppercase tracking-wide text-[color:var(--color-muted)]">
                          Statut HTTP
                        </span>
                        <span className="text-base font-semibold">
                          {result.evidence.status ?? "N/D"}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs uppercase tracking-wide text-[color:var(--color-muted)]">
                          Durée
                        </span>
                        <span className="text-base font-semibold">
                          {result.evidence.durationMs
                            ? `${result.evidence.durationMs} ms`
                            : "N/D"}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-xs uppercase tracking-wide text-[color:var(--color-muted)]">
                        Headers clés
                      </span>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {Object.entries(result.evidence.headers).map(
                          ([key, value]) => (
                            <div
                              key={key}
                              className="rounded-[12px] border border-[color:var(--color-border-subtle)] bg-[color:var(--color-surface)] px-3 py-2"
                            >
                              <p className="text-[11px] uppercase tracking-wide text-[color:var(--color-muted)]">
                                {key}
                              </p>
                              <p className="text-sm text-[color:var(--color-text-primary)]">
                                {value}
                              </p>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                    {result.evidence.bodySnippet && (
                      <div className="flex flex-col gap-1">
                        <span className="text-xs uppercase tracking-wide text-[color:var(--color-muted)]">
                          Extrait réponse
                        </span>
                        <code className="rounded-[12px] bg-[#0f172a] px-3 py-2 text-xs text-[color:var(--color-pure-white)]">
                          {result.evidence.bodySnippet}
                        </code>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </main>

        <section className="glass-card bg-[color:var(--color-surface)] p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold uppercase tracking-wide text-[color:var(--color-muted)]">
                Pourquoi
              </p>
              <h3 className="text-xl font-bold">Pourquoi cette page existe</h3>
              <p className="text-sm text-[color:var(--color-muted)]">
                Fournir un scanner dédié à React2Shell (CVE-2025-55182) pour
                vérifier rapidement si vos apps Next/React exposent la faille,
                sans exploitation ni collecte de données.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold uppercase tracking-wide text-[color:var(--color-muted)]">
                Méthode
              </p>
              <h3 className="text-xl font-bold">Sonde active non intrusive</h3>
              <p className="text-sm text-[color:var(--color-muted)]">
                Payload malformé RSC vers endpoints Flight; on observe les
                signatures digest/500 propres à React2Shell.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-sm font-semibold uppercase tracking-wide text-[color:var(--color-muted)]">
                Action
              </p>
              <h3 className="text-xl font-bold">Remédiation claire</h3>
              <p className="text-sm text-[color:var(--color-muted)]">
                Mettez à jour React / Next vers les versions corrigées, invalidez
                les builds et purge CDN; plan détaillé dans la fiche résultat.
              </p>
            </div>
          </div>
        </section>

        <footer className="glass-card flex flex-col gap-6 bg-[color:var(--color-surface)] p-6 md:flex-col md:items-start md:gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div className="flex flex-1 flex-col items-start gap-4 md:flex-row md:items-center lg:items-center">
            <Image
              src={logoSrc}
              alt="Inklura"
              width={140}
              height={46}
              className="h-auto w-auto"
            />
            <div className="md:w-full lg:w-[44rem]">
              <p className="text-sm font-semibold text-[color:var(--color-text-primary)]">
                Inklura, la super-app française
              </p>
              <p className="text-xs text-[color:var(--color-muted)]">
                Remplacez vos 6 à 16 outils par une interface unique pour
                l&apos;organisation, les projets, les finances, les clients et
                la communication.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 text-left md:items-start md:text-left lg:items-end lg:text-right">
            <a
              className="self-start text-sm font-semibold text-[color:var(--color-brand-blue)] underline decoration-2 underline-offset-4 hover:text-[color:var(--color-brand-blue)] lg:self-end"
              href="https://www.inklura.fr/"
            >
              inklura.fr
            </a>
            <p className="text-xs text-[color:var(--color-muted)] md:max-w-none lg:max-w-xs">
              30 jours gratuits, support inclus, démo live disponible.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
