import { calcForecast, holdout, scenarioCalc, solve } from "./engines";

export const SIMULATION_HOURS = 24;
export const SCENARIOS = {
  baseline: { name: "Typical demand", description: "A normal day with the modeled resources available.", growth: 0, derate: 0 },
  heatwave: { name: "Heatwave", description: "Demand rises 25% from 08:00 as cooling needs increase.", growth: 25, derate: 0 },
  outage: { name: "Resource outage", description: "Available capacity falls 25% from 08:00.", growth: 0, derate: 25 },
} as const;
export type SimulationScenario = keyof typeof SCENARIOS;
export type SimulationReview = "accepted" | "returned" | null;

export function createSimulation(scenario: SimulationScenario, budget: number) {
  const config = SCENARIOS[scenario];
  const history = Array.from({ length: 72 }, (_, i) => Math.round(440 + 80 * Math.sin(((i % 24) - 8) * Math.PI / 12) + Math.floor(i / 24) * 3));
  const forecast = calcForecast(history, "Seasonal naive", 24);
  const demand = forecast.values.map((value, hour) => Math.round(value * (hour >= 8 ? 1 + config.growth / 100 : 1) + 3 * Math.sin(hour * 1.7)));
  const capacity = demand.map((_, hour) => 580 * (hour >= 8 ? 1 - config.derate / 100 : 1));
  const base = Math.min(...capacity);
  const peak = Math.max(...forecast.values) * (1 + config.growth / 100);
  const optimization = solve({ budget, base, peak, reserve: 15 });
  const risk = scenarioCalc({ demand: Math.max(...forecast.values), capacity: 580, growth: config.growth, derate: config.derate, noise: 15, duration: 4, seed: 42 });
  return { scenario, budget, history, forecast, demand, capacity, base, peak, optimization, risk, validation: holdout(history, "synthetic") };
}

export function simulationFrame(run: ReturnType<typeof createSimulation>, elapsed: number, review: SimulationReview) {
  const hour = Math.max(0, Math.min(23, Math.floor(elapsed) - 1));
  const plan = run.optimization.plans[0];
  const added = review === "accepted" && elapsed >= 12 ? plan?.mw ?? 0 : 0;
  return { hour, demand: run.demand[hour], base: run.capacity[hour], added, available: run.capacity[hour] + added, reserve: ((run.capacity[hour] + added) / run.demand[hour] - 1) * 100, stage: elapsed < 4 ? 0 : elapsed < 8 ? 1 : elapsed < 12 ? 2 : 3 };
}
