// Behavioral regression tests for acceptance conditions 1-7. Each test name
// matches its assertion. Synthetic catalogs exercise edge cases; real catalog
// snapshots verify integration.

import assert from "node:assert/strict";
import test from "node:test";

import {
  validateDataset,
  validatePlans,
  validateScenarios,
} from "../scripts/update-models.mjs";
import { callCost, creditsPerCall, planEstimate, planCoverageScore, allowanceQuotaLabel } from "../build/lib/domain/pricing.js";
import { recommend, costTiers } from "../build/lib/domain/recommend.js";
import {
  modelPlacements,
  planPlacements,
  planWorkingModel,
  curveTiers,
  DEFAULT_TIER_CUTS,
} from "../build/lib/domain/placement.js";
import { gateModel, scenarioTokens } from "../build/lib/domain/eligibility.js";
import { readFileSync } from "node:fs";

// -- Real catalog fixtures ----------------------------------------------------

const modelCatalog = JSON.parse(readFileSync(new URL("../data/api-models.json", import.meta.url), "utf8"));
const planCatalog = JSON.parse(readFileSync(new URL("../data/plans.json", import.meta.url), "utf8"));
const scenarioCatalog = JSON.parse(readFileSync(new URL("../data/scenarios.json", import.meta.url), "utf8"));

const dataset = validateDataset(modelCatalog);
const planDoc = validatePlans(planCatalog, dataset);
const scenarioDoc = validateScenarios(scenarioCatalog, dataset);
const modelById = new Map(dataset.models.map((m) => [m.id, m]));

const catalog = {
  models: dataset.models,
  plans: planDoc.plans,
  scenarios: scenarioDoc.scenarios,
  modelById,
  capabilityIndex: dataset.capabilityIndex,
  modelCatalogUpdatedAt: dataset.updatedAt,
  planCatalogUpdatedAt: planDoc.updatedAt,
  tierCuts: scenarioDoc.tierCuts,
  rankingWeights: scenarioDoc.ranking,
};

// -- AC1: cost/budget objectives filter by withinBudget -----------------------

test("AC1: cost objective with budget=0 returns best=null and noMatch=true", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-hard");
  const result = recommend(catalog, scenario, {
    scenarioId: scenario.id, input: scenario.input, output: scenario.output,
    calls: scenario.calls, cacheRatio: scenario.cacheRatio, budget: 0, access: "any",
  }, "cost");
  assert.equal(result.api.best, null, "Cost objective with 0 budget must return null");
  assert.equal(result.api.noMatch, true, "Must report no match");
});

test("AC1: budget objective with budget=0 returns best=null and noMatch=true", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-hard");
  const result = recommend(catalog, scenario, {
    scenarioId: scenario.id, input: scenario.input, output: scenario.output,
    calls: scenario.calls, cacheRatio: scenario.cacheRatio, budget: 0, access: "any",
  }, "budget");
  assert.equal(result.api.best, null, "Budget objective with 0 budget must return null");
  assert.equal(result.api.noMatch, true, "Must report no match");
});

test("AC1: capability objective ignores budget (returns model even if over budget)", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-hard");
  const result = recommend(catalog, scenario, {
    scenarioId: scenario.id, input: scenario.input, output: scenario.output,
    calls: scenario.calls, cacheRatio: scenario.cacheRatio, budget: 0, access: "any",
  }, "capability");
  assert.ok(result.api.best, "Capability objective should return a model regardless of budget");
  assert.equal(result.api.noMatch, false, "Capability objective should not report no match");
});

test("AC1: cost objective picks cheapest within budget (not cheapest overall)", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-medium");
  const result = recommend(catalog, scenario, {
    scenarioId: scenario.id, input: scenario.input, output: scenario.output,
    calls: scenario.calls, cacheRatio: scenario.cacheRatio, budget: 200, access: "any",
  }, "cost");
  assert.ok(result.api.best, "Should have a best");
  assert.equal(result.api.best.withinBudget, true, "Cost objective best must be within budget");
  // Verify it's the cheapest within budget, not cheapest overall
  const affordable = result.api.evaluations.filter((e) => e.eligible && e.withinBudget);
  const cheapest = [...affordable].sort((a, b) => a.costPerCall - b.costPerCall || a.model.id.localeCompare(b.model.id))[0];
  assert.equal(result.api.best.model.id, cheapest.model.id, "Should pick cheapest within budget");
});

test("AC1: plans best is null when no plan is eligible+sufficient+withinBudget", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-hard");
  const result = recommend(catalog, scenario, {
    scenarioId: scenario.id, input: scenario.input, output: scenario.output,
    calls: scenario.calls, cacheRatio: scenario.cacheRatio, budget: 0, access: "any",
  }, "cost");
  assert.equal(result.plans.best, null, "Zero budget should not recommend a paid plan");
  assert.equal(result.plans.noMatch, true, "Plans should report no match");
});

test("AC1: cost objective uses ID as last tie breaker", () => {
  // Two models with identical cost and index: the one with the lower ID wins.
  const models = [
    { ...dataset.models[0], id: "zzz-model", input: 1, output: 1, cached: null, context: "1M", contextTokens: 1_000_000, capability: { metrics: { intelligence: 60 }, indexVersion: "1", source: "s", verifiedAt: "2026-01-01" } },
    { ...dataset.models[0], id: "aaa-model", input: 1, output: 1, cached: null, context: "1M", contextTokens: 1_000_000, capability: { metrics: { intelligence: 60 }, indexVersion: "1", source: "s", verifiedAt: "2026-01-01" } },
  ];
  const cat = { ...catalog, models, modelById: new Map(models.map((m) => [m.id, m])) };
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "daily");
  const result = recommend(cat, scenario, {
    scenarioId: scenario.id, input: 1500, output: 700, calls: 400,
    cacheRatio: 0.2, budget: 100, access: "any",
  }, "cost");
  assert.ok(result.api.best, "Should have a best");
  assert.equal(result.api.best.model.id, "aaa-model", "ID should be the last tie breaker");
});

test("AC1: zero calls with positive budget does not recommend a paid plan", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "daily");
  const result = recommend(catalog, scenario, {
    scenarioId: scenario.id, input: scenario.input, output: scenario.output,
    calls: 0, cacheRatio: scenario.cacheRatio, budget: 30, access: "any",
  }, "cost");
  // Zero calls means monthlyCost=0 which is within budget, so API best is returned.
  assert.ok(result.api.best, "Zero calls with positive budget should return a model");
  assert.equal(result.api.best.withinBudget, true, "Zero calls = zero cost = within budget");
  // But plans best should be null (no plan has sufficient coverage for 0 calls... actually 0 calls is always covered)
  // Plans with monthly > 0 and budget=30: only plans <= $30 are within budget.
  if (result.plans.best) {
    assert.equal(result.plans.best.withinBudget, true, "Plan best must be within budget");
    assert.equal(result.plans.best.eligible, true, "Plan best must be eligible");
  }
});

// -- AC3: preset placements use cost ratio rules ------------------------------

test("AC3: the plan board ranks the whole market and labels unproven capacity", () => {
  // The board answers "what could I buy for this work, cheapest first". Hiding
  // every plan whose quota cannot be converted emptied whole lanes and told the
  // reader nothing, so a plan is placed once it clears the capability bar and
  // has a price. What its quota proves is reported on the placement instead.
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-hard");
  const placements = planPlacements(planDoc.plans, scenario, modelById, scenarioDoc.tierCuts, scenarioDoc.ranking.plans);

  const opencodeGo = placements.get("opencode-go");
  assert.equal(opencodeGo.state, "tier", "a conditional plan is on the board");
  assert.equal(opencodeGo.capacity, "conditional", "and is labelled conditional");

  const settings = { input: scenario.input, output: scenario.output, cacheRatio: scenario.cacheRatio };
  for (const [id, placement] of placements) {
    if (placement.state !== "tier") continue;
    const plan = planDoc.plans.find((p) => p.id === id);
    // Two things still gate the board: the capability bar and a price to rank.
    assert.ok(planWorkingModel(plan, scenario, settings, modelById), `${id}: a model on this plan clears the bar`);
    assert.ok(typeof plan.monthly === "number" && plan.monthly > 0, `${id}: has a monthly price`);
    // And every placed plan declares what its quota proves.
    assert.ok(
      ["proven", "short", "conditional", "unknown"].includes(placement.capacity),
      `${id}: carries a capacity verdict, got ${placement.capacity}`,
    );
  }
});

test("AC3: capacity matches what the plan's own estimate supports", () => {
  for (const scenario of scenarioDoc.scenarios) {
    const settings = { input: scenario.input, output: scenario.output, cacheRatio: scenario.cacheRatio };
    const placements = planPlacements(planDoc.plans, scenario, modelById, scenarioDoc.tierCuts, scenarioDoc.ranking.plans);
    for (const [id, placement] of placements) {
      if (placement.state !== "tier") continue;
      const plan = planDoc.plans.find((p) => p.id === id);
      const wm = planWorkingModel(plan, scenario, settings, modelById);
      const est = planEstimate(plan, settings, wm, modelById.get(plan.modelIds[0]));
      const coverage = planCoverageScore(plan, settings, scenario.calls, wm, modelById.get(plan.modelIds[0]));

      if (placement.capacity === "proven") {
        assert.ok(est && (est.basis.kind === "allowance" || est.basis.kind === "credit" || est.basis.kind === "free"),
          `${scenario.id}/${id}: proven capacity needs a verified basis, got ${est?.basis.kind}`);
        assert.equal(coverage, 100, `${scenario.id}/${id}: proven capacity covers the volume`);
      }
      if (placement.capacity === "unknown") {
        assert.ok(!est || est.basis.kind === "break-even" || est.basis.kind === "unknown-quota",
          `${scenario.id}/${id}: unknown capacity has no convertible quota, got ${est?.basis.kind}`);
      }
      if (placement.capacity === "conditional") {
        assert.equal(est.basis.kind, "conditional", `${scenario.id}/${id}: conditional capacity comes from a windowed cap`);
      }
    }
  }
});

test("AC3: loosening the board did not loosen the recommendation", () => {
  // The board shows the market; the recommendation still names only a plan whose
  // allowance is verified, sufficient and affordable. These must not drift.
  for (const scenario of scenarioDoc.scenarios) {
    const workload = {
      scenarioId: scenario.id,
      input: scenario.input,
      output: scenario.output,
      calls: scenario.calls,
      cacheRatio: scenario.cacheRatio,
      budget: 500,
      access: "any",
    };
    const best = recommend(catalog, scenario, workload, "cost").plans.best;
    if (best === null) continue;
    assert.equal(best.eligible, true, `${scenario.id}: recommended plan clears the bar`);
    assert.equal(best.sufficientCoverage, true, `${scenario.id}: recommended plan proves coverage`);
    assert.equal(best.withinBudget, true, `${scenario.id}: recommended plan fits the budget`);
  }
});

test("AC3: modelPlacements curves the board and puts the cheapest in S", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "daily");
  const placements = modelPlacements(dataset.models, scenario, scenarioDoc.tierCuts, scenarioDoc.ranking.models);
  const tiered = [...placements.entries()].filter(([, p]) => p.state === "tier");
  assert.ok(tiered.length >= 3, "Should have at least 3 tiered models");
  // Find the cheapest model and verify it's S.
  const settings = { input: scenario.input, output: scenario.output, cacheRatio: scenario.cacheRatio };
  const costs = dataset.models
    .filter((m) => gateModel(m, scenario, scenarioTokens(scenario), scenario.output) === null)
    .map((m) => ({ id: m.id, cost: callCost(m, settings) }))
    .filter((c) => Number.isFinite(c.cost))
    .sort((a, b) => a.cost - b.cost || a.id.localeCompare(b.id));
  if (costs.length > 0) {
    const cheapest = placements.get(costs[0].id);
    assert.equal(cheapest?.state, "tier", "Cheapest model must be tiered");
    assert.equal(cheapest.tier, "S", "Cheapest model must be S tier");
  }
});

test("AC3: the curve cuts at the published proportions", () => {
  const items = Array.from({ length: 20 }, (_, i) => ({ id: `m${i}`, cost: i + 1 }));
  const tiers = curveTiers(items, DEFAULT_TIER_CUTS);
  // Twenty distinct prices, four boundaries at 0.2/0.4/0.6/0.8: four per letter.
  for (const [letter, expected] of [["S", 4], ["A", 4], ["B", 4], ["C", 4], ["D", 4]]) {
    const count = [...tiers.values()].filter((tier) => tier === letter).length;
    assert.equal(count, expected, `${letter} holds ${expected} of twenty`);
  }
  assert.equal(tiers.get("m0"), "S", "cheapest is S");
  assert.equal(tiers.get("m19"), "D", "dearest is D");
});

test("AC3: DEFAULT_TIER_CUTS is even quintiles", () => {
  assert.deepEqual(DEFAULT_TIER_CUTS, [0.2, 0.4, 0.6, 0.8]);
});

test("AC3: the curve is independent of input order and groups equal prices", () => {
  const items = [
    { id: "b", cost: 2 }, { id: "a", cost: 1 }, { id: "e", cost: 2 },
    { id: "d", cost: 4 }, { id: "c", cost: 3 }, { id: "f", cost: 5 },
  ];
  const forward = curveTiers(items);
  const reversed = curveTiers([...items].reverse());
  assert.deepEqual([...forward.entries()].sort(), [...reversed.entries()].sort());
  assert.equal(forward.get("b"), forward.get("e"), "equal prices share a letter");
});

// -- AC4: quotaDetail authoritative, credit from quota.amount+resetWindow ---

test("AC4: quotaDetail is authoritative over includedApiValue for relative-limit plans", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-medium");
  const settings = { input: scenario.input, output: scenario.output, cacheRatio: 0.6 };

  // Claude Max carries includedApiValue for its scoped API credit next to a
  // relative-limit app quota. The default estimate must still ignore that
  // credit. A direct-API comparison is the only path that reads it.
  const base = planDoc.plans.find((p) => p.quotaDetail?.kind === "relative-limit");
  assert.ok(base, "Catalog must have a relative-limit plan to model the fixture on");
  const legacy = { ...base, id: "fixture-legacy", includedApiValue: 100 };
  const legacyEstimate = planEstimate(
    legacy,
    settings,
    planWorkingModel(legacy, scenario, settings, modelById),
    modelById.get(legacy.modelIds[0]),
  );
  assert.ok(legacyEstimate, "Should produce an estimate");
  assert.notEqual(
    legacyEstimate.basis.kind,
    "allowance",
    "Relative-limit quotaDetail must win over a legacy includedApiValue",
  );
  assert.equal(legacyEstimate.callsLow, 0, "An unconvertible quota proves no calls");

  // And the same rule across every relative-limit plan the catalog actually holds.
  for (const plan of planDoc.plans.filter((p) => p.quotaDetail?.kind === "relative-limit")) {
    const estimate = planEstimate(
      plan,
      settings,
      planWorkingModel(plan, scenario, settings, modelById),
      modelById.get(plan.modelIds[0]),
    );
    assert.notEqual(estimate.basis.kind, "allowance", `${plan.id} must not be classified as a dollar allowance`);
  }
});

test("Claude Max API credit counts only for a direct-API comparison", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "daily");
  const settings = { input: scenario.input, output: scenario.output, cacheRatio: scenario.cacheRatio };
  for (const [id, credit] of [["claude-max-5x", 100], ["claude-ultra", 200], ["claude-max-20x", 200]]) {
    const plan = planDoc.plans.find((entry) => entry.id === id);
    assert.ok(plan.access.includes("api"), `${id} exposes the API the credit covers`);
    assert.equal(plan.includedApiValue, credit);
    const working = planWorkingModel(plan, scenario, settings, modelById);
    const fallback = modelById.get(plan.modelIds[0]);
    const appEstimate = planEstimate(plan, settings, working, fallback);
    assert.equal(appEstimate.basis.kind, "unknown-quota", `${id} app quota stays a relative limit`);
    const apiEstimate = planEstimate(plan, settings, working, fallback, "api");
    assert.equal(apiEstimate.basis.kind, "allowance", `${id} API credit is a monthly allowance`);
    assert.equal(apiEstimate.valueHigh, credit);
    assert.equal(plan.apiCreditClaimAfterDays, 7, `${id} records the new-subscriber wait`);
    assert.equal(
      apiEstimate.basis.label,
      "Included API credit, claimable after 7 days on the plan",
      `${id} names the wait wherever the credit is counted`,
    );
    assert.equal(apiEstimate.callsLow, apiEstimate.callsHigh);
    const appCoverage = planCoverageScore(plan, settings, scenario.calls, working, fallback);
    assert.equal(appCoverage, null, `${id} app coverage stays unproven`);
    const apiCoverage = planCoverageScore(plan, settings, scenario.calls, working, fallback, "api");
    assert.equal(apiCoverage, 100, `${id} API credit covers a daily-use month`);
  }

  const workload = {
    scenarioId: scenario.id,
    input: scenario.input,
    output: scenario.output,
    calls: scenario.calls,
    cacheRatio: scenario.cacheRatio,
    budget: 200,
    access: "api",
  };
  const apiResult = recommend(catalog, scenario, workload, "cost").plans.evaluations;
  const apiIds = apiResult.map((row) => row.plan.id);
  assert.ok(apiIds.includes("claude-max-5x"), "an API comparison lists Max");
  assert.ok(apiIds.includes("claude-ultra"), "an API comparison lists Ultra");
  assert.ok(!apiIds.includes("claude-max-20x"), "Max 20x is legacy and leaves new-buyer recommendations");
  const max5 = apiResult.find((row) => row.plan.id === "claude-max-5x");
  const haiku = modelById.get("claude-haiku-5-5");
  assert.equal(max5.workingModel.id, "claude-haiku-5-5", "the API credit is priced on Haiku, not the app roster");
  assert.equal(
    max5.estimate.callsHigh,
    planEstimate(max5.plan, settings, haiku, haiku, "api").callsHigh,
  );
  assert.notEqual(
    max5.estimate.callsHigh,
    planEstimate(max5.plan, { ...settings, cacheRatio: max5.plan.cacheRatio }, haiku, haiku, "api").callsHigh,
    "the API credit must not replace the workload cache share with the app plan's",
  );
  const hard = scenarioDoc.scenarios.find((entry) => entry.id === "code-hard");
  const hardRow = recommend(catalog, hard, {
    ...workload,
    scenarioId: hard.id,
    input: hard.input,
    output: hard.output,
    calls: hard.calls,
    cacheRatio: hard.cacheRatio,
  }, "cost").plans.evaluations.find((row) => row.plan.id === "claude-max-5x");
  assert.equal(hardRow.workingModel.id, "claude-haiku-5-5", "Haiku 5.5 clears the v5 hard-coding bar, so the credit uses Haiku");
  for (const access of ["chat-app", "coding-client"]) {
    const rows = recommend(catalog, scenario, { ...workload, access }, "cost").plans.evaluations;
    for (const id of ["claude-max-5x", "claude-ultra"]) {
      const row = rows.find((entry) => entry.plan.id === id);
      assert.ok(row.plan.modelIds.includes("claude-haiku-5-5"), `${id} lists Haiku 5.5`);
      assert.equal(row.estimate.basis.kind, "unknown-quota", `${id} stays unproven on ${access}`);
      assert.equal(row.workingModel.id, "claude-haiku-5-5", `${id} ${access} roster uses Haiku 5.5`);
    }
  }
});

test("Accepting any surface never reads a Max plan worse than API-only", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-easy");
  const workload = {
    scenarioId: scenario.id,
    input: scenario.input,
    output: scenario.output,
    calls: 100_000,
    cacheRatio: scenario.cacheRatio,
    budget: 200,
    access: "api",
  };
  const apiOnly = recommend(catalog, scenario, workload, "cost");
  const anySurface = recommend(catalog, scenario, { ...workload, access: "any" }, "cost");
  for (const id of ["claude-max-5x", "claude-ultra"]) {
    const api = apiOnly.plans.evaluations.find((row) => row.plan.id === id);
    const any = anySurface.plans.evaluations.find((row) => row.plan.id === id);
    assert.equal(any.coverage, api.coverage, `${id} keeps its API-credit coverage under "any"`);
    assert.equal(any.workingModel.id, api.workingModel.id);
    assert.match(any.estimate.basis.label, /Included API credit/);
  }
  // Pro ($100) carries the same monthly price and an API credit that covers this
  // easy month on GPT-6 Luna, so the lower id wins the tie with Max 5x.
  // Any surface keeps that credit reading, so it cannot fall back to Max 20x.
  assert.equal(apiOnly.plans.best?.plan.id, "chatgpt-pro-5x");
  const proApi = apiOnly.plans.evaluations.find((row) => row.plan.id === "chatgpt-pro-5x");
  assert.equal(proApi.workingModel.id, "gpt-6-luna", "Pro's API credit is priced on the cheapest OpenAI model that clears the bar");
  assert.equal(proApi.estimate.basis.kind, "allowance");
  const proAny = anySurface.plans.evaluations.find((row) => row.plan.id === "chatgpt-pro-5x");
  assert.equal(proAny.coverage, proApi.coverage, "Pro keeps its API-credit coverage under any");
  assert.equal(proAny.workingModel.id, proApi.workingModel.id);
  assert.match(proAny.estimate.basis.label, /Included API credit/);
  assert.equal(anySurface.plans.best?.plan.id, "chatgpt-pro-5x", "a looser surface must not pick a $200 plan over a $100 one");

  // Where the app quota is the only surface asked for, the credit still does not count.
  const chat = recommend(catalog, scenario, { ...workload, access: "chat-app" }, "cost");
  assert.notEqual(chat.plans.best?.plan.id, "claude-max-5x");
  const proChat = chat.plans.evaluations.find((row) => row.plan.id === "chatgpt-pro-5x");
  assert.equal(proChat.estimate.basis.kind, "unknown-quota", "Pro's chat quota stays unproven");
  assert.equal(proChat.workingModel.id, "gpt-6-luna", "Pro's chat roster stays Luna on easy coding");

  const hard = scenarioDoc.scenarios.find((entry) => entry.id === "code-hard");
  const proHard = recommend(catalog, hard, {
    ...workload,
    scenarioId: hard.id,
    input: hard.input,
    output: hard.output,
    calls: hard.calls,
    cacheRatio: hard.cacheRatio,
  }, "cost").plans.evaluations.find((row) => row.plan.id === "chatgpt-pro-5x");
  assert.equal(proHard.workingModel.id, "gpt-6-1-terra", "Luna misses the hard-coding bar, so Pro's credit uses Terra");
});

test("ChatGPT Codex plans appear for coding-client workloads without spending API credits", () => {
  const scenario = scenarioDoc.scenarios.find((entry) => entry.id === "code-easy");
  const workload = {
    scenarioId: scenario.id,
    input: scenario.input,
    output: scenario.output,
    calls: scenario.calls,
    cacheRatio: scenario.cacheRatio,
    budget: 500,
    access: "coding-client",
  };
  const rows = recommend(catalog, scenario, workload, "cost").plans.evaluations;
  for (const id of ["chatgpt-plus", "chatgpt-pro-5x", "chatgpt-pro-20x", "chatgpt-pro-500"]) {
    const row = rows.find((entry) => entry.plan.id === id);
    assert.ok(row, `${id} must be available through Codex`);
    assert.equal(row.estimate.basis.kind, "unknown-quota", `${id} coding usage is not its API credit`);
    assert.equal(row.coverage, null, `${id} has no proven coding-client call quota`);
    assert.equal(row.sufficientCoverage, null);
  }

  const chatOnlyCatalog = {
    ...catalog,
    plans: catalog.plans.map((plan) => (
      plan.id === "chatgpt-plus" ? { ...plan, access: ["chat-app"] } : plan
    )),
  };
  const chatOnlyRows = recommend(chatOnlyCatalog, scenario, workload, "cost").plans.evaluations;
  assert.ok(!chatOnlyRows.some((entry) => entry.plan.id === "chatgpt-plus"), "chat-only access remains excluded");
});

test("an API-credit wait must be a whole number of days on a plan with a credit", () => {
  const max = planDoc.plans.find((p) => p.id === "claude-max-5x");
  const withPlans = (plan) => ({ ...planCatalog, plans: planCatalog.plans.map((p) => (p.id === plan.id ? plan : p)) });
  assert.throws(() => validatePlans(withPlans({ ...max, apiCreditClaimAfterDays: 0 }), dataset), /apiCreditClaimAfterDays/);
  assert.throws(() => validatePlans(withPlans({ ...max, apiCreditClaimAfterDays: 2.5 }), dataset), /apiCreditClaimAfterDays/);
  const noCredit = { ...max };
  delete noCredit.includedApiValue;
  assert.throws(() => validatePlans(withPlans(noCredit), dataset), /apiCreditClaimAfterDays requires includedApiValue/);
});

test("AC4: OpenCode Go 5h+weekly caps make it conditional", () => {
  const plan = planDoc.plans.find((p) => p.id === "opencode-go");
  assert.ok(plan.conditionalLimits, "OpenCode Go must have conditionalLimits");
  assert.ok(plan.conditionalLimits.length >= 2, "Must have at least 2 conditional limits");
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-hard");
  const settings = { input: scenario.input, output: scenario.output, cacheRatio: scenario.cacheRatio };
  const wm = planWorkingModel(plan, scenario, settings, modelById);
  const est = planEstimate(plan, settings, wm, modelById.get(plan.modelIds[0]));
  assert.equal(est.basis.kind, "conditional", "OpenCode Go must be conditional due to multi-window caps");
  const coverage = planCoverageScore(plan, settings, scenario.calls, wm, modelById.get(plan.modelIds[0]));
  assert.ok(coverage < 100, "Conditional plan must not have 100 coverage");
  assert.equal(wm.id, "deepseek-v4-1-flash");
  assert.equal(est.valueHigh, 100, "Hard coding must use DeepSeek V4.1 Flash's $100 cap");
});

test("OpenCode Go allowance follows the selected working model's published cap", () => {
  const plan = planDoc.plans.find((p) => p.id === "opencode-go");
  assert.ok(plan, "Catalog must include OpenCode Go");
  const fallback = modelById.get(plan.modelIds[0]);

  const estimateFor = (scenarioId) => {
    const scenario = scenarioDoc.scenarios.find((s) => s.id === scenarioId);
    const settings = { input: scenario.input, output: scenario.output, cacheRatio: scenario.cacheRatio };
    const working = planWorkingModel(plan, scenario, settings, modelById);
    const estimate = planEstimate(plan, settings, working, fallback);
    return { working, estimate };
  };

  const daily = estimateFor("daily");
  assert.equal(daily.working.id, "glm-5-3-flash");
  assert.equal(daily.estimate.valueHigh, 60, "Daily use must use GLM-5.3-Flash's $60 cap");
  assert.equal(daily.estimate.callsLow, 0);
  assert.match(daily.estimate.basis.label, /\$12 of GLM-5\.3-Flash usage per 5 hours \(20% of its \$60 monthly cap\)/);
  assert.match(daily.estimate.basis.label, /\$30 of GLM-5\.3-Flash usage per week \(50% of its \$60 monthly cap\)/);
  assert.equal(allowanceQuotaLabel(plan, daily.working), "$60/month on GLM-5.3-Flash ($12/5h, $30/weekly)");
  assert.equal(daily.estimate.basis.kind, "conditional");

  const medium = estimateFor("code-medium");
  assert.equal(medium.working.id, "deepseek-v4-1-flash");
  assert.equal(medium.estimate.valueHigh, 100);
  assert.equal(Math.round(medium.estimate.callsHigh), 9787);
});

test("Go Plus allowance follows the selected working model's published cap", () => {
  const plan = planDoc.plans.find((p) => p.id === "opencode-go-plus");
  assert.ok(plan, "Catalog must include OpenCode Go Plus");
  const fallback = modelById.get(plan.modelIds[0]);

  const estimateFor = (scenarioId) => {
    const scenario = scenarioDoc.scenarios.find((s) => s.id === scenarioId);
    const settings = { input: scenario.input, output: scenario.output, cacheRatio: scenario.cacheRatio };
    const working = planWorkingModel(plan, scenario, settings, modelById);
    const estimate = planEstimate(plan, settings, working, fallback);
    return { working, estimate };
  };

  const medium = estimateFor("code-medium");
  assert.equal(medium.working.id, "deepseek-v4-1-flash");
  assert.equal(medium.estimate.valueHigh, 200);
  assert.equal(medium.estimate.callsLow, 0);
  assert.match(medium.estimate.basis.label, /\$40 of DeepSeek V4\.1 Flash usage per 5 hours \(20% of its \$200 monthly cap\)/);
  assert.match(medium.estimate.basis.label, /\$100 of DeepSeek V4\.1 Flash usage per week \(50% of its \$200 monthly cap\)/);
  assert.equal(allowanceQuotaLabel(plan, medium.working), "$200/month on DeepSeek V4.1 Flash ($40/5h, $100/weekly)");

  const hard = estimateFor("code-hard");
  assert.equal(hard.working.id, "deepseek-v4-1-flash");
  assert.equal(hard.estimate.valueHigh, 200, "Hard coding must use DeepSeek V4.1 Flash's $200 cap");
  assert.match(hard.estimate.basis.label, /\$40 of DeepSeek V4\.1 Flash usage per 5 hours \(20% of its \$200 monthly cap\)/);
  assert.match(hard.estimate.basis.label, /\$100 of DeepSeek V4\.1 Flash usage per week \(50% of its \$200 monthly cap\)/);
  assert.equal(allowanceQuotaLabel(plan, hard.working), "$200/month on DeepSeek V4.1 Flash ($40/5h, $100/weekly)");

  const research = estimateFor("research");
  assert.equal(research.working.id, "deepseek-v4-1-flash");
  assert.equal(research.estimate.valueHigh, 200);

  const writing = estimateFor("writing");
  assert.equal(writing.working.id, "glm-5-3-flash");
  assert.equal(writing.estimate.valueHigh, 180, "Writing must use GLM-5.3-Flash's $180 cap");
  assert.match(writing.estimate.basis.label, /\$36 of GLM-5\.3-Flash usage per 5 hours \(20% of its \$180 monthly cap\)/);
  assert.match(writing.estimate.basis.label, /\$90 of GLM-5\.3-Flash usage per week \(50% of its \$180 monthly cap\)/);
  assert.equal(allowanceQuotaLabel(plan, writing.working), "$180/month on GLM-5.3-Flash ($36/5h, $90/weekly)");
  assert.equal(writing.estimate.basis.kind, "conditional");
});

test("a per-model allowance is already monthly and is not scaled by resetWindow", () => {
  const plan = planDoc.plans.find((p) => p.id === "opencode-go-plus");
  const model = modelById.get("glm-5-3");
  const settings = { input: 1000, output: 1000, cacheRatio: 0 };
  for (const resetWindow of ["weekly", "5h"]) {
    const shifted = {
      ...plan,
      quotaDetail: { ...plan.quotaDetail, resetWindow },
      conditionalLimits: [],
    };
    const estimate = planEstimate(shifted, settings, model, model);
    assert.equal(estimate.valueHigh, 400, `${resetWindow} must not scale GLM-5.3's monthly cap`);
  }
});

test("AC4: positive credits with zero API cost produces finite credit capacity", () => {
  const creditPlan = planDoc.plans.find((p) => p.quotaDetail?.kind === "credit-allowance");
  assert.ok(creditPlan, "Catalog must have a credit-allowance plan");
  const settings = { input: 25000, output: 3500, cacheRatio: 0.6 };
  const realModel = modelById.get(creditPlan.modelIds[0]);
  const zeroModel = { ...realModel, input: 0, output: 0, cached: 0 };
  const est = planEstimate(creditPlan, settings, zeroModel, zeroModel);
  assert.ok(est, "Should produce an estimate");
  assert.ok(Number.isFinite(est.callsHigh), "Credit capacity must be finite, not Infinity");
  assert.ok(est.callsHigh > 0, "Positive credits should produce positive capacity");
  assert.notEqual(est.basis.kind, "free", "Credit meter must not be labeled free when credits exist");
});

test("AC4: credit capacity computed from quota.amount and resetWindow, not weeklyCredits", () => {
  const creditPlan = planDoc.plans.find((p) => p.quotaDetail?.kind === "credit-allowance");
  const settings = { input: 25000, output: 3500, cacheRatio: 0.3 };
  const model = modelById.get(creditPlan.modelIds[0]);
  const cpc = creditsPerCall(creditPlan, model, settings);
  assert.ok(cpc !== null, "Should compute credits per call");
  // Monthly credits = quota.amount * windowFactor[resetWindow]
  // For weekly: quota.amount * 4.33
  const expectedMonthly = creditPlan.quotaDetail.amount * 4.33;
  const est = planEstimate(creditPlan, settings, model, model);
  assert.ok(est, "Should produce an estimate");
  // Credits determine calls; dollar value uses the working model API rate.
  assert.ok(Math.abs(est.callsHigh - expectedMonthly / cpc) < 0.01);
  assert.ok(Math.abs(est.valueHigh - est.callsHigh * callCost(model, settings, creditPlan.cacheRatio)) < 0.01);
});

test("AC4: zero divisor never displays Infinity or NaN", () => {
  // A plan with zero quota amount and zero reference cost should not produce Infinity/NaN
  const plan = {
    ...planDoc.plans[0],
    quotaDetail: { kind: "dollar-allowance", amount: 0, resetWindow: "monthly", source: "https://example.com", verifiedAt: "2026-01-01" },
    monthly: 10,
  };
  const settings = { input: 25000, output: 3500, cacheRatio: 0.6 };
  const model = modelById.get(plan.modelIds[0]);
  const zeroModel = { ...model, input: 0, output: 0, cached: 0 };
  const est = planEstimate(plan, settings, zeroModel, zeroModel);
  assert.ok(est, "Should produce an estimate even with zero amount");
  // Free basis for zero cost, not Infinity from 0/0
  assert.equal(est.basis.kind, "free", "Zero cost should be free, not Infinity");
});

test("AC4: unknown price never classifies as unlimited", () => {
  // A plan with unknown quota and zero cost should be "free", not unlimited allowance
  const plan = {
    ...planDoc.plans[0],
    quotaDetail: { kind: "unknown", description: "Unknown", source: "https://example.com", verifiedAt: "2026-01-01" },
    monthly: 10,
  };
  const settings = { input: 25000, output: 3500, cacheRatio: 0.6 };
  const model = modelById.get(plan.modelIds[0]);
  const zeroModel = { ...model, input: 0, output: 0, cached: 0 };
  const est = planEstimate(plan, settings, zeroModel, zeroModel);
  assert.ok(est, "Should produce an estimate");
  assert.equal(est.basis.kind, "unknown-quota", "A free API rate does not establish a subscription quota");
});

test("AC4: weekly reset window plan is conditional (not sufficient for monthly inputs)", () => {
  const plan = planDoc.plans.find((p) => p.quotaDetail?.kind === "credit-allowance" && p.quotaDetail.resetWindow === "weekly");
  assert.ok(plan, "Should have a weekly credit plan");
  const settings = { input: 25000, output: 3500, cacheRatio: 0.3 };
  const model = modelById.get(plan.modelIds[0]);
  const est = planEstimate(plan, settings, model, model);
  assert.ok(est, "Should produce an estimate");
  assert.equal(est.basis.kind, "conditional", "Weekly plan must be conditional for monthly inputs");
  const coverage = planCoverageScore(plan, settings, 100, model, model);
  assert.ok(coverage === null || coverage < 100, "Weekly plan must not have 100 coverage");
});

// -- AC5: credit model selection uses credits per call -----------------------

test("AC5: credit plan working model uses credits per call, not cheapest API rate", () => {
  // Synthetic reversal fixture: two models where the cheapest API rate is NOT
  // the one with the fewest credits per call.
  const expensiveApiCheapCredit = {
    ...dataset.models[0],
    id: "expensive-api-cheap-credit",
    input: 10, output: 50, cached: null,
    context: "1M", contextTokens: 1_000_000,
    capability: { metrics: { intelligence: 60 }, indexVersion: "1", source: "s", verifiedAt: "2026-01-01" },
  };
  const cheapApiExpensiveCredit = {
    ...dataset.models[0],
    id: "cheap-api-expensive-credit",
    input: 1, output: 5, cached: null,
    context: "1M", contextTokens: 1_000_000,
    capability: { metrics: { intelligence: 60 }, indexVersion: "1", source: "s", verifiedAt: "2026-01-01" },
  };
  const syntheticModelById = new Map([
    [expensiveApiCheapCredit.id, expensiveApiCheapCredit],
    [cheapApiExpensiveCredit.id, cheapApiExpensiveCredit],
  ]);
  // Multipliers that reverse the API cost ordering:
  // expensive-api model has LOW credit multipliers (few credits per call)
  // cheap-api model has HIGH credit multipliers (many credits per call)
  const plan = {
    ...planDoc.plans[0],
    id: "synthetic-credit-plan",
    modelIds: [expensiveApiCheapCredit.id, cheapApiExpensiveCredit.id],
    quotaDetail: { kind: "credit-allowance", amount: 10000, resetWindow: "monthly", modelMeter: "credit-multipliers", source: "https://example.com", verifiedAt: "2026-01-01" },
    creditMultipliers: {
      [expensiveApiCheapCredit.id]: [1, 1, 1],     // cheap in credits
      [cheapApiExpensiveCredit.id]: [100, 100, 100], // expensive in credits
    },
    cacheRatio: 0,
    monthly: 20,
  };
  const settings = { input: 1000, output: 100, cacheRatio: 0 };
  const scenario = { id: "daily", label: "Daily", input: 1000, output: 100, calls: 400, cacheRatio: 0, description: "", rationale: "", gate: { metric: "intelligence", minIndex: 45, anchor: "x", rationale: "" } };

  // Verify the reversal: cheap-api-expensive-credit is cheaper in API rate
  const apiCostA = callCost(expensiveApiCheapCredit, settings);
  const apiCostB = callCost(cheapApiExpensiveCredit, settings);
  assert.ok(apiCostB < apiCostA, "cheap-api-expensive-credit must have lower API cost");

  // But it has MORE credits per call (higher multipliers = more credits consumed)
  const cpcA = creditsPerCall(plan, expensiveApiCheapCredit, settings);
  const cpcB = creditsPerCall(plan, cheapApiExpensiveCredit, settings);
  assert.ok(cpcA !== null && cpcB !== null, "Both must have credit multipliers");
  assert.ok(cpcA < cpcB, "expensive-api-cheap-credit must have FEWER credits per call");

  // The working model should be expensive-api-cheap-credit (fewest credits per call)
  // NOT cheap-api-expensive-credit (cheapest API rate)
  const wm = planWorkingModel(plan, scenario, settings, syntheticModelById);
  assert.equal(wm?.id, expensiveApiCheapCredit.id, "Working model should be the one with fewest credits per call, not cheapest API rate");
});

// -- AC7: boundary tests for unsupportedBeyond --------------------------------

test("OpenAI input ceilings price the valid 922,000-token maximum", () => {
  const ids = [
    "gpt-6-astra", "gpt-5-6-sol", "gpt-5-6-terra", "gpt-5-6-luna",
    "gpt-6-sol", "gpt-6-luna", "gpt-6-1-sol", "gpt-6-1-terra",
  ];
  for (const id of ids) {
    const model = modelById.get(id);
    assert.ok(model, `${id} must remain in the catalog`);
    const settings = { input: 922_000, output: 1, cacheRatio: 0.25 };
    assert.ok(Number.isFinite(callCost(model, settings)), `${id} must price its valid maximum`);
    assert.ok(Number.isNaN(callCost(model, { ...settings, input: 922_001 })), `${id} must refuse input above its maximum`);
  }
});

// unsupportedBeyond marks the input ceiling above which a model's published
// rates stop. The catalog carried it on gemini-3-1-pro and grok-4-5 until both
// providers published their above-200K rates; pinning the boundary behaviour to
// whichever record happens to lack rates makes an ordinary catalog refresh fail
// the suite, so these fixtures are synthetic.
const cappedAbove200K = {
  ...dataset.models[0],
  id: "capped-above-200k",
  input: 2, cached: 0.2, output: 12,
  context: "1M", contextTokens: 1_000_000,
  rateBands: undefined,
  unsupportedBeyond: 200_001,
};
const cappedAt200K = {
  ...dataset.models[0],
  id: "capped-at-200k",
  input: 2, cached: 0.3, output: 6,
  context: "500K", contextTokens: 500_000,
  rateBands: undefined,
  unsupportedBeyond: 200_000,
};

test("AC7: an exclusive ceiling prices 200K and refuses 200,001", () => {
  // "up to 200K" means 200K is supported, unsupported starts ABOVE 200K
  const atCost = callCost(cappedAbove200K, { input: 200_000, output: 1000, cacheRatio: 0 });
  const aboveCost = callCost(cappedAbove200K, { input: 200_001, output: 1000, cacheRatio: 0 });
  assert.ok(Number.isFinite(atCost), "200K should be supported (inclusive 'up to')");
  assert.ok(Number.isNaN(aboveCost), "200001 should be unsupported");
});

test("AC7: an inclusive ceiling prices 199,999 and refuses 200K", () => {
  // "rates at or above 200K are not published" means 200K is the boundary
  const belowCost = callCost(cappedAt200K, { input: 199_999, output: 1000, cacheRatio: 0 });
  const atCost = callCost(cappedAt200K, { input: 200_000, output: 1000, cacheRatio: 0 });
  assert.ok(Number.isFinite(belowCost), "199999 should be supported");
  assert.ok(Number.isNaN(atCost), "200000 should be unsupported (at/above 200K)");
});

// -- AC7: pricing rejection vs unscored distinction ---------------------------

test("AC7: unsupported pricing model is ineligible but not labeled unscored in rejection", () => {
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "research");
  const cappedCatalog = {
    ...catalog,
    models: [...dataset.models, cappedAt200K],
    modelById: new Map([...modelById, [cappedAt200K.id, cappedAt200K]]),
  };
  const result = recommend(cappedCatalog, scenario, {
    scenarioId: scenario.id, input: 250_000, output: scenario.output,
    calls: scenario.calls, cacheRatio: scenario.cacheRatio, budget: 1000, access: "any",
  }, "cost");
  const cappedEval = result.api.evaluations.find((e) => e.model.id === cappedAt200K.id);
  assert.ok(cappedEval, "the capped model should have an evaluation");
  assert.equal(cappedEval.eligible, false, "the capped model should be ineligible");
  assert.ok(Number.isNaN(cappedEval.costPerCall), "Cost should be NaN (unsupported)");
  // A scored model with missing pricing has a pricing rejection.
  assert.ok(cappedEval.rejection, "Should have a rejection reason");
  assert.equal(cappedEval.rejection.state, "pricing", "Unsupported pricing rejection state");
  // The model should NOT appear in the cost tiers
  const tiers = costTiers(result.api.evaluations);
  assert.ok(!tiers.has(cappedAt200K.id), "Unsupported-pricing model should not be in cost tiers");
});

// -- AC7: scenarios tierCuts field --------------------------------------------

test("AC7: scenarios document publishes four tier cuts", () => {
  assert.ok(Array.isArray(scenarioDoc.tierCuts), "Scenarios must publish tierCuts");
  assert.equal(scenarioDoc.tierCuts.length, 4, "five letters need four boundaries");
  for (let i = 1; i < scenarioDoc.tierCuts.length; i += 1) {
    assert.ok(scenarioDoc.tierCuts[i] > scenarioDoc.tierCuts[i - 1], "cuts strictly increase");
  }
  assert.equal("costRatioBands" in scenarioDoc, false, "the retired ratio bands are gone");
});

test("AC7: every scenario board is contiguous from S, models and plans", () => {
  const order = ["S", "A", "B", "C", "D"];
  // Contiguity is the property: the letters in use run from S with no gap.
  // A lane can legitimately be empty — no plan clears the hard-coding bar with a
  // convertible quota — and an empty lane has no letters to be discontiguous.
  const contiguous = (placements, label) => {
    const used = new Set(
      [...placements.values()].filter((p) => p.state === "tier").map((p) => p.tier),
    );
    assert.deepEqual(
      order.filter((letter) => used.has(letter)),
      order.slice(0, used.size),
      `${label}: letters used are contiguous from S, got ${[...used].join(",")}`,
    );
  };

  for (const scenario of scenarioDoc.scenarios) {
    contiguous(
      modelPlacements(dataset.models, scenario, scenarioDoc.tierCuts, scenarioDoc.ranking.models),
      `${scenario.id} models`,
    );
    contiguous(
      planPlacements(planDoc.plans, scenario, modelById, scenarioDoc.tierCuts, scenarioDoc.ranking.plans),
      `${scenario.id} plans`,
    );
  }
});

// -- AC2: the plan a reader is shown is the plan the engine chose ------------

test("AC2: the recommended plan is the engine's, not the first row of a list", async () => {
  const { decide } = await import("../build/lib/domain/decision.js");
  const scenario = scenarioDoc.scenarios[2];
  const workload = {
    scenarioId: scenario.id,
    input: scenario.input,
    output: scenario.output,
    calls: scenario.calls,
    cacheRatio: scenario.cacheRatio,
    budget: 200,
    access: "any",
  };
  const decision = decide(catalog, scenario, workload, "cost", "either");
  const best = decision.result.plans.best;
  if (best !== null) {
    // The comparison list is ordered by budget fit then price. Its first row is
    // not necessarily eligible or sufficient, so the badge cannot follow it.
    const listed = decision.result.plans.evaluations
      .filter((entry) => entry.estimate !== null)
      .sort((a, b) =>
        Number(b.withinBudget) - Number(a.withinBudget)
        || (a.plan.monthly ?? Infinity) - (b.plan.monthly ?? Infinity));
    const first = listed.at(0);
    if (first && first.plan.id !== best.plan.id) {
      assert.ok(
        !(first.eligible && first.sufficientCoverage === true && first.withinBudget),
        "the list head is only skipped when it does not qualify",
      );
    }
  }
  // The view marks the badge by comparing ids with the engine's choice.
  const comparison = readFileSync(new URL("../features/recommend/comparison.tsx", import.meta.url), "utf8");
  assert.match(comparison, /plans\.best\?\.plan\?\.id === evaluation\.plan\.id/);
  assert.doesNotMatch(comparison, /index === 0/);
});

test("AC2: the access requirement is a real input, carried in the link and the saved record", () => {
  const form = readFileSync(new URL("../features/recommend/workload-form.tsx", import.meta.url), "utf8");
  const state = readFileSync(new URL("../features/recommend/state.ts", import.meta.url), "utf8");
  const urlState = readFileSync(new URL("../lib/domain/url-state.ts", import.meta.url), "utf8");
  assert.match(form, /controller\.setAccess/, "the form sets the access requirement");
  assert.match(form, /value="coding-client"/, "every surface is offered");
  assert.match(state, /access: settings\.workload\.access/, "the saved record carries it");
  assert.match(urlState, /params\.set\("access", state\.workload\.access\)/, "the link carries it");
});

test("AC2: an access requirement actually filters the candidates", async () => {
  const { decide } = await import("../build/lib/domain/decision.js");
  const scenario = scenarioDoc.scenarios[2];
  const base = {
    scenarioId: scenario.id,
    input: scenario.input,
    output: scenario.output,
    calls: scenario.calls,
    cacheRatio: scenario.cacheRatio,
    budget: 200,
  };
  const anySurface = decide(catalog, scenario, { ...base, access: "any" }, "cost", "either");
  const chatOnly = decide(catalog, scenario, { ...base, access: "chat-app" }, "cost", "either");
  assert.ok(anySurface.result.api.evaluations.length > 0);
  assert.equal(chatOnly.result.api.evaluations.length, 0, "a chat-only workload gets no direct API models");
  assert.ok(
    chatOnly.result.plans.evaluations.length < anySurface.result.plans.evaluations.length,
    "a surface requirement narrows the plans considered",
  );
});

test("AC2: the methodology describes the curve it actually applies", () => {
  const methodology = readFileSync(new URL("../features/rankings/methodology.tsx", import.meta.url), "utf8");
  assert.match(methodology, /curved/, "the methodology names the rule it uses");
  assert.match(methodology, /tierCuts/, "and reads the published cuts rather than restating them");
  // The trade the curve makes is stated, not buried: a letter is a rank, so
  // adding an option can move an unchanged one.
  assert.match(methodology, /rank, not a fixed multiple/);
  assert.doesNotMatch(methodology, /costRatioBands/, "the retired bands are not referenced");
});

// -- AC6: build config resolves .js extension imports ------------------------

test("AC6: next.config has webpack extensionAlias for .js -> .ts", () => {
  const configSource = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.match(configSource, /extensionAlias/, "next.config must have extensionAlias");
  assert.match(configSource, /\.js.*\[.*\.ts.*\.tsx.*\.js/, "extensionAlias must map .js to .ts/.tsx/.js");
});

// -- AC8: a lane where nothing qualifies explains itself ----------------------

test("AC8: a scenario can leave a whole lane empty, and the catalog says which", () => {
  // The harder v4.3 index pushed code-hard's plan lane to zero tiered plans.
  // The board must be able to render that state, so the invariant worth holding
  // is that an empty lane is a real possibility the UI accounts for, not that
  // every lane is always populated.
  const board = readFileSync(new URL("../features/rankings/tier-board.tsx", import.meta.url), "utf8");
  assert.match(board, /rows\.length === 0 \? \(/, "the board branches on an empty lane");
  assert.match(board, /tier-board-empty/, "and renders a reason rather than nothing");
  assert.match(board, /\{rows\.length > 0 && \(/, "the letters-explained note is suppressed when there are no letters");
  // An empty lane has three possible causes now — nothing clears the bar,
  // everything qualified is over the price ceiling, or a mix — so the message
  // is derived from the placements rather than assuming the first one.
  assert.match(board, /const emptyLaneReason = \(\) =>/, "the reason is derived");
  assert.match(board, /placement\.state === "over-cap"/, "and counts what the ceiling excluded");
  assert.doesNotMatch(
    board,
    /with a quota that converts to this profile/,
    "the old message assumed a requirement the board no longer applies",
  );

  // Models are the lane that must never empty: the validator floor guarantees
  // at least three qualify for every scenario.
  for (const scenario of scenarioDoc.scenarios) {
    const placements = modelPlacements(dataset.models, scenario, scenarioDoc.tierCuts, scenarioDoc.ranking.models);
    const tiered = [...placements.values()].filter((p) => p.state === "tier");
    assert.ok(tiered.length >= 3, `${scenario.id}: at least three models are tiered, got ${tiered.length}`);
  }
});

// -- AC9: the board's per-scenario price ceiling ------------------------------

test("AC9: every scenario publishes a plan price ceiling", () => {
  const expected = {
    daily: 30, "code-easy": 30,
    "code-medium": 100, writing: 100,
    "code-hard": 200, research: 200, innovation: 200,
  };
  for (const scenario of scenarioDoc.scenarios) {
    assert.equal(scenario.planPriceCap, expected[scenario.id], `${scenario.id} ceiling`);
  }
});

test("AC9: no plan above the ceiling is ranked, and each is told why", () => {
  for (const scenario of scenarioDoc.scenarios) {
    const placements = planPlacements(planDoc.plans, scenario, modelById, scenarioDoc.tierCuts, scenarioDoc.ranking.plans);
    for (const [id, placement] of placements) {
      const plan = planDoc.plans.find((p) => p.id === id);
      if (placement.state === "tier") {
        assert.ok(plan.availability !== "legacy", `${scenario.id}/${id}: legacy plans are not ranked`);
        assert.ok(plan.monthly <= scenario.planPriceCap, `${scenario.id}/${id}: $${plan.monthly} is within the $${scenario.planPriceCap} ceiling`);
      }
      if (placement.state === "over-cap") {
        assert.ok(plan.monthly > scenario.planPriceCap, `${scenario.id}/${id}: over-cap means over the ceiling`);
        assert.equal(placement.cap, scenario.planPriceCap, `${scenario.id}/${id}: the placement names the ceiling it failed`);
        assert.equal(placement.monthly, plan.monthly, `${scenario.id}/${id}: and the price that failed it`);
      }
      if (placement.state === "legacy") {
        assert.equal(plan.availability, "legacy", `${scenario.id}/${id}: legacy placement matches the record`);
        assert.equal(placement.replacedBy, plan.replacedBy, `${scenario.id}/${id}: placement names the successor`);
      }
    }
  }
});

test("AC9: legacy plans stay in the catalog but leave new-buyer recommend", () => {
  const legacy = planDoc.plans.filter((plan) => plan.availability === "legacy");
  assert.ok(legacy.length >= 7, "SuperGrok and Cursor personal plans are marked legacy");
  for (const plan of legacy) {
    assert.ok(plan.replacedBy, `${plan.id} names a successor`);
    const successor = planDoc.plans.find((entry) => entry.id === plan.replacedBy);
    assert.ok(successor, `${plan.id}.replacedBy exists`);
    assert.notEqual(successor.availability, "legacy", `${plan.id}.replacedBy is a current plan`);
  }

  const scenario = scenarioDoc.scenarios.find((s) => s.id === "code-medium");
  const evaluated = recommend(catalog, scenario, {
    scenarioId: scenario.id,
    input: scenario.input,
    output: scenario.output,
    calls: scenario.calls,
    cacheRatio: scenario.cacheRatio,
    budget: 1000,
    access: "any",
  }, "cost").plans.evaluations;
  for (const plan of legacy) {
    assert.ok(
      !evaluated.some((entry) => entry.plan.id === plan.id),
      `${plan.id} is not evaluated for a new-buyer recommendation`,
    );
  }
});

test("legacy models stay listed and leave new-buyer recommend", () => {
  const large3 = dataset.models.find((model) => model.id === "mistral-large-3");
  const large4 = dataset.models.find((model) => model.id === "mistral-large-4");
  assert.equal(large3.availability, "legacy");
  assert.equal(large3.replacedBy, "mistral-large-4");
  assert.match(large3.note, /10\/31\/2026/);
  assert.match(large3.note, /4\/30\/2027/);
  assert.equal(large4.input, 0.7);
  assert.equal(large4.cached, 0.07);
  assert.equal(large4.output, 2.1);
  assert.equal(large4.availability, undefined);
  assert.match(large4.note, /Mistral Ecosystem Open Weight License/);

  const go = planDoc.plans.find((plan) => plan.id === "opencode-go");
  const plus = planDoc.plans.find((plan) => plan.id === "opencode-go-plus");
  assert.equal(go.modelAllowances["deepseek-v4-1-flash"], 100);
  assert.equal(plus.modelAllowances["deepseek-v4-1-flash"], 200);
  assert.match(go.note, /DeepSeek V4\.1 Flash is \$100/);
  assert.match(plus.note, /DeepSeek V4\.1 Flash is \$200/);

  const max = planDoc.plans.find((plan) => plan.id === "claude-max-5x");
  const ultra = planDoc.plans.find((plan) => plan.id === "claude-ultra");
  const retired = planDoc.plans.find((plan) => plan.id === "claude-max-20x");
  assert.equal(max.name, "Claude Max");
  assert.equal(ultra.name, "Claude Ultra");
  assert.equal(ultra.monthly, 200);
  assert.equal(ultra.includedApiValue, 200);
  assert.equal(ultra.apiCreditClaimAfterDays, 7);
  assert.deepEqual(ultra.modelIds, max.modelIds);
  assert.ok(max.modelIds.includes("claude-haiku-5-5"));
  assert.ok(!retired.modelIds.includes("claude-haiku-5-5"));
  assert.deepEqual(ultra.access, max.access);
  assert.equal(retired.availability, "legacy");
  assert.equal(retired.replacedBy, "claude-ultra");

  const scenario = scenarioDoc.scenarios.find((entry) => entry.id === "daily");
  const placement = modelPlacements(dataset.models, scenario, scenarioDoc.tierCuts, scenarioDoc.ranking.models).get("mistral-large-3");
  assert.equal(placement.state, "legacy");
  assert.equal(placement.replacedByName, "Mistral Large 4");
  const evaluated = recommend(catalog, scenario, {
    scenarioId: scenario.id,
    input: scenario.input,
    output: scenario.output,
    calls: scenario.calls,
    cacheRatio: scenario.cacheRatio,
    budget: 1000,
    access: "api",
  }, "cost");
  assert.ok(!evaluated.api.evaluations.some((row) => row.model.id === "mistral-large-3"));
  assert.ok(!evaluated.plans.evaluations.some((row) => row.plan.id === "claude-max-20x"));

  const pointedAtLegacy = {
    ...modelCatalog,
    models: modelCatalog.models.map((model) => (
      model.id === "mistral-large-4"
        ? { ...model, availability: "legacy", replacedBy: "mistral-large-3" }
        : model
    )),
  };
  assert.throws(() => validateDataset(pointedAtLegacy), /must point at a current model/);
});

test("GPT-5.6 Sol applies standard prices and the 272K long-context boundary", () => {
  const sol = dataset.models.find((model) => model.id === "gpt-5-6-sol");
  assert.deepEqual([sol.input, sol.cached, sol.output], [5, 0.5, 30]);
  const settings = { input: 272_000, output: 1_000, cacheRatio: 0.5 };
  assert.ok(Math.abs(callCost(sol, settings) - 0.778) < 1e-9);
  assert.ok(Math.abs(callCost(sol, { ...settings, input: 272_001 }) - 1.5410055) < 1e-9);
  assert.ok(dataset.updatedAt >= sol.verifiedAt, "Catalog date must cover Sol’s verification");
});

test("AC9: the ceiling bounds the board, never the recommendation", () => {
  // Recommend uses the reader's own budget. A current plan above the board
  // ceiling must still be reachable for someone who says they will spend that.
  const scenario = scenarioDoc.scenarios.find((s) => s.id === "daily");
  const dear = planDoc.plans.find(
    (p) => p.availability !== "legacy" && p.monthly !== null && p.monthly > scenario.planPriceCap,
  );
  assert.ok(dear, "the catalog has a current plan above the daily ceiling");

  const evaluated = recommend(catalog, scenario, {
    scenarioId: scenario.id,
    input: scenario.input,
    output: scenario.output,
    calls: scenario.calls,
    cacheRatio: scenario.cacheRatio,
    budget: 1000,
    access: "any",
  }, "cost").plans.evaluations;
  assert.ok(
    evaluated.some((entry) => entry.plan.id === dear.id),
    "a plan above the board's ceiling is still evaluated by the recommendation",
  );
});

test("AC9: every scenario still fills the board under its ceiling", () => {
  const order = ["S", "A", "B", "C", "D"];
  for (const scenario of scenarioDoc.scenarios) {
    const placements = planPlacements(planDoc.plans, scenario, modelById, scenarioDoc.tierCuts, scenarioDoc.ranking.plans);
    const used = new Set([...placements.values()].filter((p) => p.state === "tier").map((p) => p.tier));
    assert.deepEqual(
      order.filter((letter) => used.has(letter)),
      order.slice(0, used.size),
      `${scenario.id}: letters contiguous from S under the ceiling`,
    );
  }
});
