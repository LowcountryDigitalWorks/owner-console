import { expect, test } from "vitest";
import { fixturesForScenario } from "../data/scenarios";
import {
  replayItems,
  summaryRows,
  cacheLabel,
  directory,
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
