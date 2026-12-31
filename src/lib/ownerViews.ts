import { homeOwnerItems } from "./contracts";
import type { FixtureItem } from "./types";
export type Insight = FixtureItem & {
  milestone?: { version: string; proof: string };
  usage?: {
    input: number;
    cached: number;
    billedCents: number | null;
    period: string;
  };
};

const sample = {
  observedAt: "2026-10-07T13:00:00Z",
  source: "Synthetic replay · run 42",
  trust: "Fresh",
  escalation: "none",
  relevance: "BROWSE",
  condition: "healthy",
} as const;

export const replayItems: Insight[] = [
  {
    ...sample,
    id: "sample-collector",
    area: "Reports",
    title: "Weekly digest · missing page",
    summary:
      "The worker finished. Page two was never read, so the digest remains on hold.",
    condition: "blocked",
    lifecycle: "COMPLETE",
    trust: "Partial",
    nextStep:
      "Reporting lead · resume at page two before advancing the checkpoint.",
    evidence: [
      {
        ...sample,
        trust: "Partial",
        label: "Coverage",
        detail:
          "Expected pages 1–3. Received 1 and 3. Last verified checkpoint 12:00 UTC.",
      },
    ],
  },
  {
    ...sample,
    id: "sample-check",
    area: "Systems",
    title: "Website Care · comparing pages",
    summary: "Care worker checked 8 of 12 sample pages at 13:00 UTC.",
    lifecycle: "RUNNING",
    nextStep: "Verify the remaining four pages.",
    usage: {
      input: 10000,
      cached: 8500,
      billedCents: null,
      period: "Sample run 42",
    },
  },
  {
    ...sample,
    id: "sample-release",
    area: "Deliverables",
    title: "Report template released",
    summary: "The sample release was accepted and published.",
    lifecycle: "COMPLETE",
    milestone: {
      version: "v1.2",
      proof: "Synthetic release receipt R-12 · accepted 7 Oct 2026",
    },
  },
];

export type Row = (item: Insight) => boolean;
export const blocked: Row = (i) =>
  i.condition === "blocked" || i.lifecycle === "BLOCKED";
export const active: Row = (i) =>
  i.lifecycle === "RUNNING" && i.trust === "Fresh" && i.condition === "healthy";
export const released: Row = (i) =>
  i.lifecycle === "COMPLETE" &&
  i.trust === "Fresh" &&
  i.condition === "healthy" &&
  !!i.milestone?.proof.trim() &&
  !!i.milestone.version.trim();
export const finance: Row = (i) => !!i.usage || i.area === "Finance";
export const directory: [string, string, string, Row][] = [
  ["overview", "Overview", "Decisions, exceptions and activity", () => true],
  [
    "organization",
    "Organization",
    "People and responsibilities",
    (i) => ["People", "GM"].includes(i.area),
  ],
  [
    "activity",
    "Live Activity",
    "Progress at the last observation",
    (i) => !!i.lifecycle,
  ],
  [
    "products",
    "Products",
    "Deliverables and releases",
    (i) => ["Deliverables", "Web / Services"].includes(i.area),
  ],
  [
    "automation",
    "Automation",
    "Workflow progress and recovery",
    (i) => ["Systems", "Reports"].includes(i.area) || blocked(i),
  ],
  [
    "inference",
    "Inference",
    "Measured usage and cache coverage",
    (i) => !!i.usage,
  ],
  [
    "engineering",
    "Engineering",
    "Systems, security and checks",
    (i) => ["Systems", "Security"].includes(i.area),
  ],
  [
    "research",
    "Research",
    "Reports and source coverage",
    (i) => i.area === "Reports",
  ],
  ["software", "Software", "Providers and tools", (i) => !!i.provider],
  [
    "approvals",
    "Approvals",
    "Explicit owner requests",
    (i) => homeOwnerItems([i]).length > 0,
  ],
  ["evidence", "Evidence", "Source records and freshness", () => true],
];

export function cacheLabel(input: number, cached: number) {
  return Number.isSafeInteger(input) &&
    Number.isSafeInteger(cached) &&
    input > 0 &&
    cached >= 0 &&
    cached <= input
    ? ((100 * cached) / input).toFixed(1) + "% of input cached"
    : "Cache rate unknown";
}

// Home-only filters are routable. Search stays scoped to the eleven product sections.
export const sections: typeof directory = [
  ...directory,
  ["blocked", "Blocked work", "Confirmed blocks in this snapshot", blocked],
  [
    "running",
    "Work in progress",
    "Fresh progress at the observation time",
    active,
  ],
  ["cost", "Costs", "Measured usage and finance records", finance],
  ["releases", "Verified milestones", "Accepted release evidence", released],
];
function costSummary(items: Insight[]) {
  const charges = items.filter((i) => i.usage);
  const period = charges[0]?.usage?.period;
  if (
    !period?.trim() ||
    new Set(charges.map((i) => i.id)).size !== charges.length
  )
    return "Spend unknown";
  let cents = 0;
  for (const item of charges) {
    const n = item.usage?.billedCents;
    if (
      item.trust !== "Fresh" ||
      item.condition === "unknown" ||
      typeof n !== "number" ||
      !Number.isSafeInteger(n) ||
      n < 0 ||
      !Number.isSafeInteger(cents + n)
    )
      return "Spend unknown";
    cents += n;
  }
  if (charges.some((i) => i.usage?.period !== period))
    return "Multiple periods · view charges";
  return period + " · $" + (cents / 100).toFixed(2) + " recorded";
}
export function summaryRows(items: Insight[]) {
  const rows = items.filter((i) => i.relevance !== "SUPPRESS");
  const owners = homeOwnerItems(rows);
  const cost = costSummary(rows);
  const gaps = rows.filter(
    (i) => i.trust !== "Fresh" || i.condition === "unknown",
  );
  const milestones = rows.filter(released);
  const shipped = milestones[0];
  const total = new Set(milestones.map((i) => i.id)).size;
  return [
    [
      "What needs me?",
      owners.length
        ? "See NOW · " + owners.length + " in this view"
        : "No request shown",
      "approvals",
    ],
    [
      "What failed or stalled?",
      [rows.find(blocked)?.title, gaps.length ? "Incomplete evidence" : null]
        .filter(Boolean)
        .join(" · ") || "No confirmed block shown",
      rows.some(blocked) ? "blocked" : "evidence",
    ],
    [
      "What is working right now?",
      rows.find(active)?.title ?? "No verified activity shown",
      "running",
    ],
    ["What is costing us money?", cost, "cost"],
    [
      "What shipped?",
      total > 1
        ? total + " verified milestones"
        : shipped
          ? shipped.title + " · " + shipped.milestone?.version
          : "No verified release shown",
      "releases",
    ],
  ] as const;
}
