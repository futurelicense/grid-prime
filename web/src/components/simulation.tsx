"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createSimulation, SCENARIOS, SIMULATION_HOURS, simulationFrame, type SimulationReview, type SimulationScenario } from "@/lib/simulation";
import styles from "./simulation.module.css";

const STAGES = ["Model", "Predict", "Optimize", "Deliver"];
const number = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 1 });

export function Simulation() {
  const [scenario, setScenario] = useState<SimulationScenario>("heatwave");
  const [budget, setBudget] = useState(60);
  const [speed, setSpeed] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [review, setReview] = useState<SimulationReview>(null);
  const [reason, setReason] = useState("");
  const run = useMemo(() => createSimulation(scenario, budget), [scenario, budget]);
  const frame = simulationFrame(run, elapsed, review);
  const waiting = elapsed === 12 && review === null;
  const complete = elapsed === SIMULATION_HOURS;
  const plan = run.optimization.plans[0];

  useEffect(() => {
    if (!playing || waiting || complete) return;
    const timer = window.setInterval(() => setElapsed(current => Math.min(SIMULATION_HOURS, current + 1)), 1000 / speed);
    return () => window.clearInterval(timer);
  }, [playing, waiting, complete, speed]);

  const reset = () => { setPlaying(false); setElapsed(0); setReview(null); setReason(""); };
  const events = [
    { at: 1, title: "Synthetic observations arriving", text: "72 consecutive historical demand hours loaded for the demo region." },
    { at: 4, title: "Next-day forecast calculated", text: `Seasonal-naive forecast generated. Prior-day holdout MAE: ${number(run.validation.metrics[0].mae)} MW.` },
    { at: 8, title: scenario === "baseline" ? "Baseline scenario evaluated" : `${SCENARIOS[scenario].name} begins`, text: `${SCENARIOS[scenario].description} Modeled shortfall probability before intervention: ${number(run.risk.prob * 100)}%.` },
    { at: 9, title: "Resource portfolios compared", text: `${run.optimization.count} portfolios meet the $${budget}m budget and 15% reserve constraint at the scenario-adjusted forecast peak.` },
    { at: 12, title: "Human review required", text: plan ? "Inspect the proposed plan below, then accept or return it." : "No portfolio meets both constraints. Return the plan and restart with a different budget." },
    ...(review ? [{ at: 12, title: review === "accepted" ? "You accepted the demo plan" : "You returned the demo plan", text: `${reason.trim()} ${review === "accepted" ? "The selected resources are now included in the simulated capacity." : "The simulation continues without additional resources."}` }] : []),
    { at: 24, title: "Simulation complete", text: "A synthetic day has finished. Review the result, or restart to compare another scenario or budget." },
  ].filter(event => event.at <= elapsed);
  const visible = run.demand.slice(0, elapsed);
  const x = (hour: number) => 48 + hour / 23 * 690;
  const maxY = 850;
  const y = (value: number) => 240 - value / maxY * 200;
  const line = (values: number[]) => values.map((value, i) => `${i ? "L" : "M"}${x(i)},${y(value)}`).join(" ");
  const capacity = run.capacity.slice(0, elapsed).map((value, i) => value + (review === "accepted" && i >= 11 ? plan?.mw ?? 0 : 0));
  const summary = complete ? "Completed" : waiting ? "Awaiting your review" : playing ? "Running" : elapsed ? "Paused" : "Ready to start";

  return <div className={styles.page}>
    <header className={styles.header}><Link href="/" className={styles.brand}>GRID-PRIME</Link><nav aria-label="Simulation navigation"><Link href="/">Home</Link><Link href="/case">Open workspace</Link></nav></header>
    <main className={styles.main}>
      <div className={styles.intro}><div><p className={styles.eyebrow}>INTERACTIVE PLATFORM DEMO</p><h1>Watch a grid-planning day unfold.</h1><p>Follow the data, inspect the forecast, compare resources, and make the review decision.</p></div><span className={styles.badge}>Synthetic simulation</span></div>
      <p className={styles.disclaimer}>This accelerated demo uses synthetic observations and GRID-PRIME’s forecasting, scenario, and optimization engines. It is not live grid telemetry. Your choices stay in this demo and do not change a case.</p>
      <section className={styles.controls} aria-label="Simulation controls">
        <label>Scenario<select value={scenario} disabled={elapsed > 0 || playing} onChange={event => setScenario(event.target.value as SimulationScenario)}>{Object.entries(SCENARIOS).map(([key, config]) => <option key={key} value={key}>{config.name}</option>)}</select></label>
        <label>Budget: ${budget}m<input type="range" min="0" max="80" step="5" value={budget} disabled={elapsed > 0 || playing} onChange={event => setBudget(Number(event.target.value))} aria-valuetext={`${budget} million dollars`} /></label>
        <label>Playback speed<select value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value="1">1 hour / second</option><option value="2">2 hours / second</option><option value="4">4 hours / second</option></select></label>
        <div className={styles.buttons}><button className={styles.primary} disabled={waiting || complete} onClick={() => setPlaying(current => !current)}>{waiting ? "Review plan below" : complete ? "Completed" : playing ? "Pause" : elapsed ? "Resume" : "Start simulation"}</button><button className={styles.secondary} onClick={reset}>Restart</button></div>
        <p className={styles.controlNote}>{elapsed > 0 ? "Restart to change the scenario or budget." : SCENARIOS[scenario].description} Playback pauses for your review halfway through.</p>
      </section>
      <section className={styles.dashboard} aria-label="Simulation workspace">
        <div className={styles.runHeader}><p role="status" aria-live="polite">{summary}</p><span>Demo day · {String(elapsed).padStart(2, "0")}:00 / 24:00</span></div>
        <progress value={elapsed} max={24} aria-label="Simulation progress" />
        <ol className={styles.stages} aria-label="Planning stages">{STAGES.map((stage, i) => <li key={stage} aria-current={frame.stage === i ? "step" : undefined}><span>{i < frame.stage ? "✓" : i + 1}</span><strong>{stage}</strong><small>{complete || i < frame.stage ? "Complete" : i === frame.stage ? elapsed ? "In progress" : "Ready" : "Upcoming"}</small></li>)}</ol>
        <div className={styles.metrics}>{[["Demand", elapsed ? `${number(frame.demand)} MW` : "—"], ["Available capacity", elapsed ? `${number(frame.available)} MW` : "—"], ["Headroom / demand", elapsed ? `${number(frame.reserve)}%` : "—"], ["Added resources", review === "accepted" ? `${number(frame.added)} MW` : "0 MW"]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
        <div className={styles.chartHeader}><div><h2>Demand & available capacity</h2><p>Each tick reveals the next synthetic hour.</p></div><div className={styles.legend}><span>Demand</span><span>Forecast</span><span>Capacity</span></div></div>
        <svg className={styles.chart} viewBox="0 0 780 285" role="img" aria-label={`Synthetic demand and capacity through hour ${elapsed}. ${elapsed ? `Demand ${number(frame.demand)} MW; available capacity ${number(frame.available)} MW.` : "Start the simulation to reveal observations."}`}>
          {[0, 200, 400, 600, 800].map(value => <g key={value}><line x1="48" x2="738" y1={y(value)} y2={y(value)} stroke="#dbe6df"/><text x="38" y={y(value) + 5} textAnchor="end" fill="#53685f" fontSize="13">{value}</text></g>)}
          <text x="10" y="20" fill="#53685f" fontSize="13">MW</text>
          {[0, 6, 12, 18, 23].map(hour => <text key={hour} x={x(hour)} y="270" textAnchor="middle" fill="#53685f" fontSize="13">{String(hour).padStart(2, "0")}:00</text>)}
          {elapsed >= 4 && <path d={line(run.forecast.values)} fill="none" stroke="#6b7fa6" strokeWidth="2.5" strokeDasharray="6 6"/>}
          {elapsed > 0 && <><path d={line(capacity)} fill="none" stroke="#b66a24" strokeWidth="3"/><path d={line(visible)} fill="none" stroke="#14684e" strokeWidth="3.5"/><circle cx={x(elapsed - 1)} cy={y(visible[elapsed - 1])} r="5" fill="#14684e"/></>}
        </svg>
        <p className={styles.chartNote}>Capacity includes selected resources only after you accept the plan. This illustration assumes immediate availability; it does not model construction time, power flow, or dispatch.</p>
      </section>
      <div className={styles.bottom}>
        <section className={styles.panel}><p className={styles.eyebrow}>OPTIMIZE & DELIVER</p><h2>{elapsed < 9 ? "A resource plan will appear here." : !plan ? "No feasible portfolio found." : "Inspect the proposed portfolio."}</h2>
          {elapsed < 9 ? <p>The optimizer compares combinations of resources against your budget and a 15% reserve target at the scenario-adjusted peak.</p> : <>
            <p>Forecast scenario peak: <strong>{number(run.peak)} MW</strong> · Available baseline: <strong>{number(run.base)} MW</strong></p>
            {plan ? <><ul className={styles.resources}>{plan.selected.length ? plan.selected.map(resource => <li key={resource.name}><span>{resource.name}</span><strong>{resource.mw} MW · ${resource.cost}m</strong></li>) : <li>No additional resources required.</li>}</ul><p className={styles.planTotal}>Total ${plan.cost}m of ${budget}m · {plan.mw} MW added</p></> : <p className={styles.warning}>The current budget cannot fund a portfolio that meets the reserve target. You can return this plan, finish the demo, and restart with a higher budget.</p>}
            {waiting ? <div className={styles.review}><label htmlFor="simulation-reason">Your review reason<textarea id="simulation-reason" value={reason} onChange={event => setReason(event.target.value)} maxLength={500} placeholder="Explain why you would accept or return this plan." /></label><div className={styles.buttons}><button className={styles.primary} disabled={!plan || !reason.trim()} onClick={() => setReview("accepted")}>Accept plan</button><button className={styles.secondary} disabled={!reason.trim()} onClick={() => setReview("returned")}>Return plan</button></div><p>A written reason is required. {playing ? "Playback resumes after your decision." : "Choose Resume after your decision to continue."}</p></div> : review ? <p className={styles.decision}><strong>Demo decision: {review}</strong><br/>{reason}</p> : <p>Review opens at 12:00. Playback will pause so you can decide.</p>}
          </>}
          {complete && <div className={styles.finish}><h3>Your simulated day is complete.</h3><p>{review === "accepted" ? "You accepted the portfolio and watched capacity change." : "You returned the plan and watched the day continue without added resources."} Final modeled headroom is {number(frame.reserve)}% of demand; this is not a validated reliability outcome.</p><Link href="/case">Try the case workspace</Link></div>}
        </section>
        <section className={styles.panel}><p className={styles.eyebrow}>ACTIVITY TIMELINE</p><h2>See the workflow happen.</h2>{events.length ? <ol className={styles.events}>{events.map((event, i) => <li key={`${event.title}-${i}`}><span>{String(event.at).padStart(2, "0")}:00</span><div><h3>{event.title}</h3><p>{event.text}</p></div></li>)}</ol> : <p>Press Start simulation to watch observations arrive and each planning stage progress.</p>}</section>
      </div>
    </main><footer className={styles.footer}>GRID-PRIME · Model · Predict · Optimize · Deliver<br/>Synthetic research demonstration. No live grid connection.</footer>
  </div>;
}
