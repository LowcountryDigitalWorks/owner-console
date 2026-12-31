import { expect, test } from "vitest";
import { fixturesForScenario } from "../data/scenarios";
import {
  replayItems,
  summaryRows,
  cacheLabel,
  directory,
  sections,
  released,
} from "./ownerViews";
test("an incomplete collection can finish without owner escalation or release", () => {
  const [owner, blocked, active, cost, milestone] = summaryRows(
    fixturesForScenario("replay"),
  );
  expect(owner[1]).toBe("No request shown");
  expect(blocked[1]).toContain("missing page");
  expect(active[1]).toContain("Website Care");
  expect(cost[1]).toBe("Spend unknown");
  expect(milestone[1]).toContain("v1.2");
  expect(released({ ...replayItems[2]!, trust: "Stale" })).toBe(false);
  expect(released({ ...replayItems[2]!, milestone: undefined })).toBe(false);
});
test("no missing data silently becomes zero or a verified release", () => {
  expect(summaryRows([])[3][1]).toBe("Spend unknown");
  expect(summaryRows(fixturesForScenario("trust-failure"))[1][1]).toContain(
    "Incomplete evidence",
  );
  expect(summaryRows(fixturesForScenario("calm"))[4][1]).toBe(
    "No verified release shown",
  );
  for (const [a, b] of [
    [0, 0],
    [50, 55],
    [50, -1],
    [NaN, 0],
  ] as const)
    expect(cacheLabel(a, b)).toContain("unknown");
  expect(cacheLabel(10000, 8500)).toContain("85.0%");
});
test("eleven distinct destinations and only explicit owner interrupts", () => {
  expect(new Set(directory.map((d) => d[0])).size).toBe(11);
  const packet = fixturesForScenario("decision").find((i) => i.packet)!;
  expect(summaryRows([packet])[0][1]).toContain("NOW");
  expect(summaryRows([{ ...packet, relevance: "BRIEF" }])[0][1]).toBe(
    "No request shown",
  );
  expect(summaryRows([{ ...packet, escalation: "none" }])[0][1]).toBe(
    "No request shown",
  );
});

test("Home links resolve to the same eleven sections or four named filters", () => {
  expect(directory).toHaveLength(11);
  const extras = sections
    .filter((s) => !directory.includes(s))
    .map((s) => s[0]);
  expect(extras).toEqual(["blocked", "running", "cost", "releases"]);
  const links = new Set(sections.map((s) => s[0]));
  expect(links.size).toBe(15);
  for (const sample of [[], replayItems])
    for (const [, , slug] of summaryRows(sample))
      expect(links.has(slug)).toBe(true);
});
test("sum only fresh unique usage for the same period and keep unknowns explicit", () => {
  const bill = (id: string, billedCents: number | null, period = "Week 1") => ({
    ...replayItems[1]!,
    id,
    usage: { ...replayItems[1]!.usage!, period, billedCents },
  });
  const a = bill("a", 110),
    b = bill("b", 210);
  expect(summaryRows([a, b])[3][1]).toBe("Week 1 · $3.20 recorded");
  expect(summaryRows([b, a])[3][1]).toBe(summaryRows([a, b])[3][1]);
  expect(summaryRows([a, bill("b", 0, "Week 2")])[3][1]).toContain(
    "Multiple periods",
  );
  for (const other of [
    a,
    bill("b", null),
    bill("b", -1),
    bill("b", NaN),
    { ...b, trust: "Partial" as const },
  ])
    expect(summaryRows([a, other])[3][1]).toBe("Spend unknown");
  expect(summaryRows([a, { ...b, relevance: "SUPPRESS" }])[3][1]).toContain(
    "$1.10",
  );
});
test("count distinct released items without crediting a build or a stale receipt", () => {
  const a = replayItems[2]!,
    b = { ...a, id: "second", title: "Second release" };
  expect(summaryRows([a, a, b])[4][1]).toBe("2 verified milestones");
  expect(summaryRows([b, { ...a, trust: "Stale" }])[4][1]).toContain(
    "Second release",
  );
});
