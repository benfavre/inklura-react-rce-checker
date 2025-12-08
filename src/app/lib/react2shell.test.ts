import { afterEach, describe, expect, it, mock } from "bun:test";
import { scanReact2Shell } from "./react2shell";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("scanReact2Shell", () => {
  it("detects a high-confidence signature", async () => {
    const fetchMock = mock(
      async () =>
        new Response('E{"digest":"test-digest"}', {
          status: 500,
          headers: { "content-type": "text/x-component" },
        }),
    );

    // @ts-expect-error bun mock assignment
    globalThis.fetch = fetchMock;

    const result = await scanReact2Shell("https://example.com");

    expect(result.vulnerable).toBe(true);
    expect(result.confidence).toBe("high");
    expect(fetchMock.mock.calls.length).toBeGreaterThan(0);
  });

  it("handles network errors gracefully", async () => {
    const fetchMock = mock(async () => {
      throw new Error("network down");
    });

    // @ts-expect-error bun mock assignment
    globalThis.fetch = fetchMock;

    const result = await scanReact2Shell("https://example.org");

    expect(result.vulnerable).toBe(false);
    expect(result.reason.toLowerCase()).toContain("network");
  });

  it("follows redirects and keeps POST payload", async () => {
    let callCount = 0;

    const fetchMock = mock(async (url: string, init?: RequestInit) => {
      callCount += 1;

      if (callCount === 1) {
        return new Response(null, {
          status: 302,
          headers: { location: "https://example.com/_next/flight?__flight__=1" },
        });
      }

      expect(init?.method).toBe("POST");
      expect(init?.body).toBeDefined();

      return new Response('E{"digest":"redirected"}', {
        status: 500,
        headers: { "content-type": "text/x-component" },
      });
    });

    // @ts-expect-error bun mock assignment
    globalThis.fetch = fetchMock;

    const result = await scanReact2Shell("http://example.com");

    expect(result.vulnerable).toBe(true);
    expect(result.confidence).toBe("high");
    expect(callCount).toBe(2);
    expect(result.evidence?.endpoint).toBe(
      "https://example.com/_next/flight?__flight__=1",
    );
  });

  it("detects unexpected-token function error signature", async () => {
    const fetchMock = mock(
      async () =>
        new Response("SyntaxError: Unexpected token 'function'\nFunction [as then]", {
          status: 500,
          headers: { "content-type": "text/plain" },
        }),
    );

    // @ts-expect-error bun mock assignment
    globalThis.fetch = fetchMock;

    const result = await scanReact2Shell("https://example.net");

    expect(result.vulnerable).toBe(true);
    expect(result.confidence).toBe("high");
  });

  it("sets Next-Action header to reach the server action parser", async () => {
    const fetchMock = mock(async (_url: string, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      expect(headers["Next-Action"]).toBe("probe");
      return new Response('E{"digest":"sig"}', {
        status: 500,
        headers: { "content-type": "text/x-component" },
      });
    });

    // @ts-expect-error bun mock assignment
    globalThis.fetch = fetchMock;

    const result = await scanReact2Shell("https://example.com");

    expect(result.vulnerable).toBe(true);
    expect(result.confidence).toBe("high");
  });
});

