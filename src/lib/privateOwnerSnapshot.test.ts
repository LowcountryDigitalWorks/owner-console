import { describe, expect, it, vi } from "vitest";
import {
  advancePrivateClock,
  loadPrivateOwnerSnapshot,
  nextPrivateExpiry,
  parsePrivateOwnerSnapshot,
  privateCardTrust,
} from "./privateOwnerSnapshot";

const observed = "2026-01-01T12:00:00Z";
const authority =
  "https://github.com/LowcountryDigitalWorks/business-operations";
const modules: Record<string, string[]> = {
  portfolio: ["portfolio-workstream-counts", "portfolio-material-exceptions"],
  github_work: ["github-open-pr-queue", "github-ci-exceptions"],
  capacity: ["capacity-entitlement-metadata", "capacity-runtime-exceptions"],
  automation: ["automation-flow-exceptions"],
  security: ["security-poam-summary"],
  growth: ["growth-actionable-leads"],
  clients_engagements: ["clients-engagement-references"],
  quick_actions: ["quick-action-deep-links"],
};

function fixture() {
  return {
    schema_version: "ldw.owner-snapshot.v1",
    source_manifest_version: "ldw.owner-snapshot-manifest.v1",
    generated_at: observed,
    data_classification: "internal-sanitized",
    summary: {
      total_cards: 11,
      healthy: 0,
      attention: 0,
      blocked: 1,
      waiting: 0,
      unknown: 10,
      stale_sources: 0,
    },
    modules: Object.fromEntries(
      Object.entries(modules).map(([name, ids]) => [
        name,
        {
          title: "Synthetic " + name,
          cards: ids.map((id) => {
            const ci = id === "github-ci-exceptions";
            const portfolio = name === "portfolio";
            return {
              schema_version: "ldw.owner-snapshot.v1",
              card_id: id,
              title: "Synthetic " + id,
              state: ci ? "blocked" : "unknown",
              summary: ci ? "Synthetic scan cancelled" : "Synthetic unknown",
              source: {
                system: ci ? "github" : portfolio ? "portfolio" : "synthetic",
                authority_ref: ci
                  ? "github:checks/failing"
                  : portfolio
                    ? "portfolio/CONTROL_TOWER.yaml"
                    : "synthetic",
                observed_at: ci ? observed : null,
                freshness: ci ? "fresh" : "unknown",
              },
              evidence_refs: ["synthetic-evidence"],
              deep_link: ci
                ? authority + "/actions"
                : portfolio
                  ? authority + "/blob/main/portfolio/CONTROL_TOWER.yaml"
                  : "https://example.invalid/synthetic",
              action_mode: portfolio ? "read-only" : "link-only",
              data_classification: "internal-sanitized",
            };
          }),
        },
      ]),
    ),
  };
}

describe("private one-shot snapshot renderer boundary", () => {
  it("maps only approved cards with unknown coverage and no owner escalation", () => {
    const value = parsePrivateOwnerSnapshot(fixture());
    expect(value.items.map((item) => item.id)).toEqual([
      "github-ci-exceptions",
      "portfolio-workstream-counts",
      "portfolio-material-exceptions",
    ]);
    expect(value.omittedUnknown).toBe(8);
    expect(value.items[0]).toMatchObject({
      condition: "blocked",
      escalation: "none",
      relevance: "BRIEF",
      observedAt: observed,
    });
    expect(value.items[1]).toMatchObject({
      trust: "Unknown",
      observedAt: null,
    });
  });

  it("ages the selected GitHub card at its accepted six-hour boundary", () => {
    const value = parsePrivateOwnerSnapshot(fixture());
    const time = Date.parse(observed);
    const item = value.items[0]!;
    expect(privateCardTrust(value, item, time)).toBe("Fresh");
    expect(nextPrivateExpiry(value, time)).toBe(time + 21600000);
    expect(privateCardTrust(value, item, time + 21600000)).toBe("Stale");
    expect(privateCardTrust(value, item, time - 1)).toBe("Unknown");
    expect(item.condition).toBe("blocked");
  });

  it("rejects duplicate, malformed, missing or unapproved live cards", () => {
    const duplicate = fixture();
    duplicate.modules.github_work!.cards[0] =
      duplicate.modules.github_work!.cards[1]!;
    expect(() => parsePrivateOwnerSnapshot(duplicate)).toThrow();

    const wrongSource = fixture();
    wrongSource.modules.github_work!.cards[1]!.source.authority_ref = "wrong";
    expect(() => parsePrivateOwnerSnapshot(wrongSource)).toThrow();

    const wrongLink = fixture();
    wrongLink.modules.github_work!.cards[1]!.deep_link =
      "https://example.invalid";
    expect(() => parsePrivateOwnerSnapshot(wrongLink)).toThrow();

    const missing = fixture();
    delete missing.modules.capacity;
    expect(() => parsePrivateOwnerSnapshot(missing)).toThrow();

    const extraLive = fixture();
    extraLive.modules.capacity!.cards[0]!.state = "blocked";
    extraLive.summary.blocked++;
    extraLive.summary.unknown--;
    expect(() => parsePrivateOwnerSnapshot(extraLive)).toThrow();

    const badCount = fixture();
    badCount.summary.unknown = 0;
    expect(() => parsePrivateOwnerSnapshot(badCount)).toThrow();

    expect(() => parsePrivateOwnerSnapshot(null)).toThrow();
  });

  it("requires a fresh network read of the protected JSON and no-store", async () => {
    const fetcher = vi.fn(async () => {
      return new Response(JSON.stringify(fixture()), {
        headers: {
          "content-type": "application/json",
          "cache-control": "private, no-store, max-age=0",
        },
      });
    });
    const signal = new AbortController().signal;
    const value = await loadPrivateOwnerSnapshot(signal, fetcher);
    expect(value.items[0]?.condition).toBe("blocked");
    expect(fetcher).toHaveBeenCalledWith("/owner-snapshot.json", {
      cache: "no-store",
      credentials: "same-origin",
      redirect: "error",
      signal: expect.any(AbortSignal),
    });
  });

  it("rejects Access HTML, denied responses, invalid JSON and cacheable JSON", async () => {
    const signal = new AbortController().signal;
    const cases = [
      new Response("<html>Login</html>", {
        headers: { "content-type": "text/html", "cache-control": "no-store" },
      }),
      new Response(null, { status: 403 }),
      new Response("invalid", {
        headers: {
          "content-type": "application/json",
          "cache-control": "no-store",
        },
      }),
      new Response(JSON.stringify(fixture()), {
        headers: {
          "content-type": "application/json",
          "cache-control": "public, max-age=60",
        },
      }),
    ];
    for (const response of cases) {
      await expect(
        loadPrivateOwnerSnapshot(signal, async () => response),
      ).rejects.toThrow();
    }
  });

  it("rejects invalid calendar instants without Date normalization", () => {
    for (const generated of [
      "2026-02-29T12:00:00Z",
      "2026-02-30T12:00:00Z",
      "2026-04-31T12:00:00Z",
      "2026-12-03T24:00:00Z",
      "1900-02-29T12:00:00Z",
    ]) {
      const value = fixture();
      value.generated_at = generated;
      expect(() => parsePrivateOwnerSnapshot(value)).toThrow();
    }
    const value = fixture();
    value.generated_at = "2028-02-29T12:00:00.123+00:00";
    expect(parsePrivateOwnerSnapshot(value).generatedAt).toBe(
      value.generated_at,
    );
    value.modules.github_work!.cards[1]!.source.observed_at =
      "2026-02-30T12:00:00Z";
    expect(() => parsePrivateOwnerSnapshot(value)).toThrow();
  });

  it("does not make an expired card fresh on wall-clock rollback", () => {
    const value = parsePrivateOwnerSnapshot(fixture());
    const item = value.items[0]!;
    const start = Date.parse(observed);
    const initial = advancePrivateClock(null, start, 0);
    const expired = advancePrivateClock(initial, start + 25200000, 25200000);
    const rollback = advancePrivateClock(
      expired,
      start + 18000000,
      25201000,
    );
    expect(privateCardTrust(value, item, expired.effective)).toBe("Stale");
    expect(privateCardTrust(value, item, rollback.effective)).toBe("Stale");
    expect(rollback.effective).toBeGreaterThan(expired.effective);
    const invalid = advancePrivateClock(rollback, start, 0);
    expect(privateCardTrust(value, item, invalid.effective)).toBe("Unknown");
    expect(nextPrivateExpiry(value, invalid.effective)).toBeNull();
  });

  it("rejects declared or streamed oversize and invalid UTF-8", async () => {
    const signal = new AbortController().signal;
    const headers = {
      "content-type": "application/json",
      "cache-control": "private, no-store",
    };
    for (const length of ["131073", "1.5", "-1"]) {
      const response = new Response(JSON.stringify(fixture()), {
        headers: { ...headers, "content-length": length },
      });
      await expect(
        loadPrivateOwnerSnapshot(signal, async () => response),
      ).rejects.toThrow("Private owner snapshot unavailable or invalid.");
    }
    for (const bytes of [
      new Uint8Array(131073),
      new Uint8Array([0xc3, 0x28]),
      new Uint8Array([0xe2, 0x82]),
    ]) {
      const response = new Response(bytes, { headers });
      await expect(
        loadPrivateOwnerSnapshot(signal, async () => response),
      ).rejects.toThrow("Private owner snapshot unavailable or invalid.");
    }
  });

  it("preserves split Unicode and accepts exactly the decoded byte cap", async () => {
    const value = fixture();
    value.modules.github_work!.cards[1]!.summary = "Synthetic café 🌊";
    const encoder = new TextEncoder();
    const json = JSON.stringify(value);
    const bytes = encoder.encode(
      json + " ".repeat(131072 - encoder.encode(json).length),
    );
    const split = bytes.indexOf(0xc3) + 1;
    expect(split).toBeGreaterThan(0);
    const response = new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes.slice(0, split));
          controller.enqueue(bytes.slice(split));
          controller.close();
        },
      }),
      {
        headers: {
          "content-type": "application/json",
          "cache-control": "private, no-store",
        },
      },
    );
    const loaded = await loadPrivateOwnerSnapshot(
      new AbortController().signal,
      async () => response,
    );
    expect(loaded.items[0]?.summary).toBe("Synthetic café 🌊");
  });

  it("bounds stalled headers and stalled body and honors lifecycle abort", async () => {
    const never = () => new Promise<Response>(() => {});
    await expect(
      loadPrivateOwnerSnapshot(new AbortController().signal, never, 20),
    ).rejects.toThrow("Private owner snapshot unavailable or invalid.");

    let cancelled = false;
    const response = new Response(
      new ReadableStream<Uint8Array>({
        cancel() {
          cancelled = true;
        },
      }),
      {
        headers: {
          "content-type": "application/json",
          "cache-control": "private, no-store",
        },
      },
    );
    await expect(
      loadPrivateOwnerSnapshot(
        new AbortController().signal,
        async () => response,
        20,
      ),
    ).rejects.toThrow("Private owner snapshot unavailable or invalid.");
    expect(cancelled).toBe(true);

    const parent = new AbortController();
    const pending = loadPrivateOwnerSnapshot(parent.signal, never);
    parent.abort();
    await expect(pending).rejects.toThrow(
      "Private owner snapshot unavailable or invalid.",
    );
  });
});
