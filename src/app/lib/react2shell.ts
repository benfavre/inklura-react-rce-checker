export type Confidence = "high" | "medium" | "low";

export type ScanEvidence = {
  endpoint: string;
  status: number | null;
  durationMs: number | null;
  headers: Record<string, string>;
  bodySnippet?: string;
  error?: string;
};

export type ScanResult = {
  target: string;
  vulnerable: boolean;
  confidence: Confidence;
  reason: string;
  evidence?: ScanEvidence;
};

type ScanOptions = {
  timeoutMs?: number;
};

const PAYLOAD_BOUNDARY = "----inklura-react-boundary";
const SAFE_RSC_PAYLOAD = [
  `--${PAYLOAD_BOUNDARY}`,
  "Content-Type: text/x-component",
  "",
  // Malformed RSC frame that should trigger digest/error paths without
  // executing arbitrary code.
  '0:["$K",null,"require","fs"]',
  `--${PAYLOAD_BOUNDARY}--`,
  "",
].join("\r\n");

const DEFAULT_TIMEOUT_MS = 10_000;
const BODY_SNIPPET_LIMIT = 320;
const HEADER_WHITELIST = ["content-type", "server", "x-powered-by"];
const REDIRECT_LIMIT = 3;
const NEXT_ACTION_HEADER = "Next-Action";

function normalizeTarget(target: string): URL {
  const url = new URL(target);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("URL must start with http or https");
  }
  return url;
}

function buildCandidates(base: URL): string[] {
  const paths = [
    "/_next/flight?__flight__=1",
    "/?__flight__=1",
    "/_next/data/index.rsc",
  ];

  const urls = paths.map((p) => {
    const u = new URL(p, base);
    return u.toString();
  });

  return Array.from(new Set(urls));
}

function pickHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of HEADER_WHITELIST) {
    const value = headers.get(key);
    if (value) out[key] = value;
  }
  return out;
}

function analyze(
  status: number | null,
  body: string | null,
  headers: Record<string, string>,
): { vulnerable: boolean; confidence: Confidence; reason: string } {
  const snippet = (body || "").trimStart();

  if (
    status === 500 &&
    (snippet.includes("Unexpected token 'function'") ||
      snippet.includes("Function [as then]") ||
      snippet.includes("Chunk.prototype.then"))
  ) {
    return {
      vulnerable: true,
      confidence: "high",
      reason:
        "Réponse 500 avec erreur 'Unexpected token function' liée à la désérialisation RSC.",
    };
  }
  if (status === 500 && snippet.startsWith('E{"digest"')) {
    return {
      vulnerable: true,
      confidence: "high",
      reason:
        "Réponse 500 avec digest RSC détectée — signature connue de React2Shell.",
    };
  }

  if (
    status === 500 &&
    (snippet.toLowerCase().includes("react") ||
      headers["content-type"]?.includes("text/x-component"))
  ) {
    return {
      vulnerable: true,
      confidence: "medium",
      reason:
        "Erreur serveur sur payload RSC malformé — comportement compatible React2Shell.",
    };
  }

  if (headers["content-type"]?.includes("text/x-component")) {
    return {
      vulnerable: false,
      confidence: "low",
      reason:
        "Endpoint RSC exposé mais pas de signature d'exécution. Vérifiez la version React/Next.",
    };
  }

  return {
    vulnerable: false,
    confidence: "low",
    reason: "Aucune signature React2Shell détectée sur les endpoints sondés.",
  };
}

async function probe(
  endpoint: string,
  timeoutMs: number,
): Promise<ScanEvidence> {
  let current = endpoint;
  let redirects = 0;
  const started = performance.now();

  while (redirects <= REDIRECT_LIMIT) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(current, {
        method: "POST",
        redirect: "manual",
        headers: {
          "Content-Type": `multipart/mixed; boundary=${PAYLOAD_BOUNDARY}`,
          Accept: "text/x-component",
          [NEXT_ACTION_HEADER]: "probe",
          "User-Agent": "Inklura-React2Shell-Scanner/1.0",
        },
        body: SAFE_RSC_PAYLOAD,
        signal: controller.signal,
      });

      const location = res.headers.get("location");
      if (
        location &&
        res.status >= 300 &&
        res.status < 400 &&
        redirects < REDIRECT_LIMIT
      ) {
        clearTimeout(timeout);
        redirects += 1;
        current = new URL(location, current).toString();
        continue;
      }

      const durationMs = Math.round(performance.now() - started);
      const text = await res.text();

      return {
        endpoint: current,
        status: res.status,
        durationMs,
        headers: pickHeaders(res.headers),
        bodySnippet: text.slice(0, BODY_SNIPPET_LIMIT),
      };
    } catch (error) {
      return {
        endpoint: current,
        status: null,
        durationMs: Math.round(performance.now() - started),
        headers: {},
        error: error instanceof Error ? error.message : "Erreur inconnue",
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    endpoint: current,
    status: null,
    durationMs: Math.round(performance.now() - started),
    headers: {},
    error: "Trop de redirections",
  };
}

export async function scanReact2Shell(
  target: string,
  options?: ScanOptions,
): Promise<ScanResult> {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const base = normalizeTarget(target);
  const candidates = buildCandidates(base);

  let lastEvidence: ScanEvidence | undefined;

  for (const endpoint of candidates) {
    const evidence = await probe(endpoint, timeoutMs);
    lastEvidence = evidence;

    if (evidence.error) {
      continue;
    }

    const verdict = analyze(evidence.status, evidence.bodySnippet ?? null, {
      ...evidence.headers,
    });

    if (verdict.vulnerable) {
      return {
        target: base.toString(),
        ...verdict,
        evidence,
      };
    }
  }

  return {
    target: base.toString(),
    vulnerable: false,
    confidence: "low",
    reason:
      lastEvidence?.error ??
      "Aucune signature React2Shell détectée sur les endpoints sondés.",
    evidence: lastEvidence,
  };
}

