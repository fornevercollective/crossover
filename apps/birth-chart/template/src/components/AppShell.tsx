"use client";

import { useEffect, useMemo, useState, useTransition, type CSSProperties } from "react";
import type { ChartBundle, TabId } from "../lib/types";
import { ChartWheel } from "./ChartWheel";
import { BODY_GLYPHS, SIGN_GLYPHS, formatDeg, lonToSign } from "../lib/astro-shared";

const TAB_LABELS: Record<TabId, string> = {
  chart: "Chart",
  reading: "Reading",
  forecast: "Forecast",
  health: "Health Notes",
};

export function AppShell({ initial }: { initial: ChartBundle }) {
  const tabs = initial.enabledTabs?.length ? initial.enabledTabs : (["chart"] as TabId[]);
  const [tab, setTab] = useState<TabId>(tabs[0]);
  const [data, setData] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const enabledTabs = data.enabledTabs?.length ? data.enabledTabs : tabs;

  useEffect(() => {
    if (!enabledTabs.includes(tab)) setTab(enabledTabs[0]);
  }, [enabledTabs, tab]);

  useEffect(() => {
    document.documentElement.dataset.tab = tab;
  }, [tab]);

  const themeStyle = useMemo(() => {
    const t = data.config.theme ?? {};
    const style: Record<string, string> = {};
    if (t.accent) style["--brass"] = t.accent;
    if (t.accentHot) style["--brass-hot"] = t.accentHot;
    if (t.sea) style["--sea"] = t.sea;
    if (t.accent) style["--line"] = `${t.accent}47`;
    if (t.accent) style["--wheel-ring"] = `${t.accent}8c`;
    if (t.accentHot) style["--wheel-angle"] = `${t.accentHot}d9`;
    if (t.accent) style["--aspect-conj"] = `${t.accent}bf`;
    return style as CSSProperties;
  }, [data.config.theme]);

  function refresh() {
    startTransition(async () => {
      try {
        setError(null);
        const res = await fetch("/api/chart", { cache: "no-store" });
        if (!res.ok) throw new Error(await res.text());
        const json = (await res.json()) as ChartBundle;
        setData(json);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to refresh chart");
      }
    });
  }

  const asc = lonToSign(data.angles.asc);
  const mc = lonToSign(data.angles.mc);
  const eyebrow = data.config.eyebrow?.trim() || "Private natal almanac";
  const greeting = data.config.greeting?.trim();

  return (
    <div className="app" style={themeStyle}>
      <div className="sky" aria-hidden="true" />
      <header className="top">
        <div className="brand-block">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="brand">{data.config.displayName}</h1>
          <p className="lede">
            {data.config.date} · {data.config.time} ({data.config.timeZone}) · {data.config.placeLabel}
          </p>
          {greeting ? <p className="greeting">{greeting}</p> : null}
        </div>
        <div className="top-meta">
          {data.config.isSample ? (
            <span className="badge sample">Sample data</span>
          ) : (
            <span className="badge private">Private chart</span>
          )}
          <span className="meta-line">Ephemeris: {data.ephemeris}</span>
          <button type="button" className="ghost-btn" onClick={refresh} disabled={pending}>
            {pending ? "Updating…" : "Recalculate"}
          </button>
        </div>
      </header>

      <nav className="tabs" aria-label="Sections">
        {enabledTabs.map((id) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "tab active" : "tab"}
            onClick={() => setTab(id)}
          >
            {TAB_LABELS[id]}
          </button>
        ))}
      </nav>

      {error ? <p className="error-banner">{error}</p> : null}

      <main className="main">
        {tab === "chart" ? (
          <section className="panel chart-panel animate-in">
            <div className="wheel-wrap">
              <ChartWheel
                bodies={data.bodies}
                cusps={data.cusps}
                angles={data.angles}
                aspects={data.aspects}
              />
            </div>
            <div className="chart-side">
              <h2>Angles</h2>
              <ul className="kv">
                <li>
                  <span>Ascendant</span>
                  <strong>
                    {SIGN_GLYPHS[asc.sign]} {asc.sign} {formatDeg(asc.degInSign)}
                  </strong>
                </li>
                <li>
                  <span>Midheaven</span>
                  <strong>
                    {SIGN_GLYPHS[mc.sign]} {mc.sign} {formatDeg(mc.degInSign)}
                  </strong>
                </li>
              </ul>

              <h2>Planets</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Body</th>
                      <th>Sign</th>
                      <th>House</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bodies.map((b) => (
                      <tr key={b.body}>
                        <td>
                          <span className="glyph">{BODY_GLYPHS[b.body]}</span> {b.body}
                        </td>
                        <td>
                          {SIGN_GLYPHS[b.sign]} {b.sign} {formatDeg(b.degInSign)}
                        </td>
                        <td>{b.house ?? "—"}</td>
                        <td>{b.retrograde ? "Rx" : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h2>Elements & modalities</h2>
              <div className="balance">
                {Object.entries(data.balance.elements).map(([k, v]) => (
                  <div key={k} className="balance-row">
                    <span>{k}</span>
                    <div className="bar">
                      <i style={{ width: `${(v / 10) * 100}%` }} />
                    </div>
                    <strong>{v}</strong>
                  </div>
                ))}
                {Object.entries(data.balance.modalities).map(([k, v]) => (
                  <div key={k} className="balance-row">
                    <span>{k}</span>
                    <div className="bar modal">
                      <i style={{ width: `${(v / 10) * 100}%` }} />
                    </div>
                    <strong>{v}</strong>
                  </div>
                ))}
              </div>

              <h2>Major aspects</h2>
              <ul className="aspect-list">
                {data.aspects.slice(0, 16).map((a) => (
                  <li key={`${a.a}-${a.type}-${a.b}`}>
                    <span>
                      {a.a} <em>{a.type}</em> {a.b}
                    </span>
                    <span className="orb">{a.orb.toFixed(1)}°</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {tab === "reading" ? (
          <section className="panel reading-panel animate-in">
            <header className="section-head">
              <h2>Natal reading</h2>
              <p>Placement-by-placement report in a timing / electional voice for one life.</p>
            </header>
            <div className="reading-grid">
              <article>
                <h3>Planets & angles</h3>
                {data.readings.placements.map((p) => (
                  <div key={p.title} className="reading-card">
                    <h4>{p.title}</h4>
                    <p>{p.text}</p>
                  </div>
                ))}
              </article>
              <article>
                <h3>Houses</h3>
                {data.readings.houses.map((h) => (
                  <div key={h.title} className="reading-card">
                    <h4>{h.title}</h4>
                    <p>{h.text}</p>
                  </div>
                ))}
                <h3>Major aspects</h3>
                {data.readings.aspects.map((a) => (
                  <div key={a.title} className="reading-card">
                    <h4>{a.title}</h4>
                    <p>{a.text}</p>
                  </div>
                ))}
              </article>
            </div>
          </section>
        ) : null}

        {tab === "forecast" ? (
          <section className="panel forecast-panel animate-in">
            <header className="section-head">
              <h2>Forecast timeline</h2>
              <p>
                Upcoming outer-planet weather, returns, eclipse windows, stations, and progressions
                {data.config.forecastDays ? ` (next ~${data.config.forecastDays} days)` : ""}.
              </p>
            </header>
            <div className="horizon-legend">
              <span>Weeks</span>
              <span>Months</span>
              <span>Year</span>
            </div>
            <ol className="timeline">
              {data.forecast.map((e) => (
                <li key={e.id} data-horizon={e.horizon} data-kind={e.kind}>
                  <div className="tl-date">
                    <time dateTime={e.date}>{e.date}</time>
                    {e.endDate ? <span className="tl-end">→ {e.endDate}</span> : null}
                    <span className="tl-kind">{e.kind}</span>
                  </div>
                  <div className="tl-body">
                    <h3>{e.title}</h3>
                    <p>{e.summary}</p>
                    {e.healthNote ? <p className="tl-health">{e.healthNote}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {tab === "health" ? (
          <section className="panel health-panel animate-in">
            <header className="section-head">
              <h2>Health & vitality notes</h2>
              <p>Vitality-focused notes on houses and hard aspects — symbolic reflection only, no remedies.</p>
            </header>
            <p className="disclaimer">{data.disclaimer}</p>
            <div className="health-list">
              {data.health.map((n) => (
                <article key={n.id} className="health-card" data-severity={n.severity}>
                  <h3>{n.title}</h3>
                  <p>{n.body}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <footer className="foot">
        <p>{data.disclaimer}</p>
      </footer>
    </div>
  );
}
