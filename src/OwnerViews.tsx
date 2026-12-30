import { useState } from "react";
import { homeOwnerItems } from "./lib/contracts";
import {
  type Insight,
  cacheLabel,
  blocked,
  active,
  released,
  finance,
  directory,
  summaryRows,
} from "./lib/ownerViews";
import "./ownerViews.css";

export function Questions({ items }: { items: Insight[] }) {
  return (
    <section className="section-block" aria-labelledby="questions-title">
      <div className="section-heading">
        <h2 id="questions-title">At a glance</h2>
        <a className="back-link" href="#advanced">
          Advanced →
        </a>
      </div>
      <div className="oc-summary">
        {summaryRows(items).map(([label, value, slug]) => (
          <a key={label} href={"#advanced/" + slug}>
            <strong>{label}</strong>
            <span>{value}</span>
            <span aria-hidden="true">→</span>
          </a>
        ))}
      </div>
    </section>
  );
}

function RecordDetails({ item }: { item: Insight }) {
  const u = item.usage;
  return (
    <details className="oc-record">
      <summary>
        {item.title}{" "}
        <small>
          {item.trust} · {item.lifecycle ?? item.condition}
        </small>
      </summary>
      <p>{item.summary}</p>
      {item.nextStep && <p>{item.nextStep}</p>}
      {u && (
        <p>
          {u.period} · {u.input} input · {u.cached} cached ·{" "}
          {cacheLabel(u.input, u.cached)} ·{" "}
          {u.billedCents === null
            ? "Billed cost unknown"
            : "Billed $" + (u.billedCents / 100).toFixed(2)}
        </p>
      )}
      {released(item) && (
        <p>
          {item.milestone?.version} · {item.milestone?.proof}
        </p>
      )}
      <p className="oc-source">
        {item.source} · {item.id} ·{" "}
        <time dateTime={item.observedAt}>{item.observedAt}</time> ·{" "}
        {item.condition}
      </p>
      {item.evidence?.map((e) => (
        <p key={e.label}>
          {e.label} · {e.detail} · {e.source} · {e.observedAt} · {e.trust}
        </p>
      ))}
      {item.packet && homeOwnerItems([item]).length > 0 && (
        <a className="back-link" href={"#packet/" + item.id}>
          Open owner packet →
        </a>
      )}
    </details>
  );
}

export function Advanced({
  items,
  route,
}: {
  items: Insight[];
  route: string;
}) {
  const [query, setQuery] = useState("");
  const sections: typeof directory = [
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
  const selected = sections.find(([slug]) => route === "advanced/" + slug);
  const shown = directory.filter((entry) =>
    entry
      .slice(0, 3)
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const records = items.filter(
    (i) => i.relevance !== "SUPPRESS" && selected?.[3](i),
  );
  return (
    <div className="page-width oc-directory">
      <header className="page-heading">
        <a className="back-link" href={selected ? "#advanced" : "#more"}>
          ← {selected ? "Advanced" : "More"}
        </a>
        <h1 tabIndex={-1}>{selected?.[1] ?? "Advanced"}</h1>
        <p>
          {selected?.[2] ?? "Browse the selected synthetic snapshot."} ·{" "}
          <a href="#home">Simple view</a>
        </p>
      </header>
      {selected ? (
        <section key={route} aria-label={selected[1]}>
          {records.length === 0 && (
            <p className="panel">
              No matching evidence in this snapshot. Coverage is unknown.
            </p>
          )}
          {records.map((item) => (
            <RecordDetails key={item.id} item={item} />
          ))}
          {selected[0] !== "evidence" && (
            <a className="back-link" href="#advanced/evidence">
              Inspect all visible sources →
            </a>
          )}
        </section>
      ) : (
        <>
          <label>
            Find a section
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try reports or usage"
            />
          </label>
          <p role="status">
            {shown.length
              ? shown.length + " sections"
              : "No matches. Try another search."}
          </p>
          <div className="browse-grid">
            {shown.map(([slug, title, detail]) => (
              <a className="browse-card" key={slug} href={"#advanced/" + slug}>
                <strong>{title} →</strong>
                <span>{detail}</span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
