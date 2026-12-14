import assert from "node:assert/strict";
import test from "node:test";
import { createSimulation, SCENARIOS, simulationFrame } from "./simulation";

test("all scenarios produce reproducible finite demand, forecast and risk results", () => {
  for (const scenario of Object.keys(SCENARIOS) as (keyof typeof SCENARIOS)[]) {
    const run = createSimulation(scenario, 60);
    assert.deepEqual(run, createSimulation(scenario, 60));
    assert.equal(run.history.length, 72);
    assert.equal(run.demand.length, 24);
    assert.ok([...run.demand, ...run.forecast.values, ...run.forecast.low, ...run.forecast.high, run.risk.prob].every(Number.isFinite));
    assert.ok(run.optimization.feasible);
    for (const plan of run.optimization.plans) {
      assert.ok(plan.cost <= 60);
      assert.ok(run.base + plan.mw >= run.peak * 1.15);
    }
  }
});

test("heatwave and outage change the modeled conditions from hour eight", () => {
  const typical = createSimulation("baseline", 60);
  const heat = createSimulation("heatwave", 60);
  const outage = createSimulation("outage", 60);
  assert.deepEqual(heat.demand.slice(0, 8), typical.demand.slice(0, 8));
  assert.ok(heat.demand[8] > typical.demand[8]);
  assert.equal(outage.capacity[7], 580);
  assert.equal(outage.capacity[8], 435);
  assert.ok(heat.risk.prob > typical.risk.prob);
});

test("unfunded stressed scenarios remain infeasible", () => {
  assert.equal(createSimulation("heatwave", 0).optimization.feasible, false);
  assert.equal(createSimulation("outage", 0).optimization.feasible, false);
});

test("resources enter the simulation only after an accepted review", () => {
  const run = createSimulation("heatwave", 60);
  assert.equal(simulationFrame(run, 11, "accepted").added, 0);
  assert.equal(simulationFrame(run, 12, null).added, 0);
  assert.equal(simulationFrame(run, 24, "returned").added, 0);
  assert.equal(simulationFrame(run, 12, "accepted").added, run.optimization.plans[0].mw);
  assert.equal(simulationFrame(run, 24, "accepted").hour, 23);
});
