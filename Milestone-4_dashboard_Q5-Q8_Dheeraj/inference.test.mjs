import {test} from "node:test";
import assert from "node:assert/strict";
import {hourComparison, correlationInference, routeInference} from "./inference.mjs";

test("hour comparison uses only hours reliable in both groups", () => {
  const best = [{ok: true, value: 1}, {ok: true, value: 4}, {ok: false, value: 0}];
  const worst = [{ok: true, value: 5}, {ok: true, value: 2}, {ok: true, value: 10}];
  assert.deepEqual(hourComparison(best, worst), {n: 2, higher: 1, meanGap: 1});
  assert.deepEqual(hourComparison([{ok: false}], [{ok: true}]), {n: 0});
});

test("correlation reports a Fisher interval for nonconstant groups", () => {
  const result = correlationInference([[1, 1], [2, 4], [3, 2], [4, 5], [5, 3]]);
  assert.ok(Math.abs(result.r - 0.5) < 1e-12);
  assert.ok(result.lower < result.r && result.upper > result.r);
  assert.equal(result.n, 5);
});

test("correlation explains when a comparison or interval is unavailable", () => {
  assert.match(correlationInference([[1, 2], [2, 3]]).reason, /four/);
  assert.match(correlationInference([[1, 1], [1, 2], [1, 3], [1, 4]]).reason, /constant/);
  const perfect = correlationInference([[1, 2], [2, 4], [3, 6], [4, 8]]);
  assert.equal(perfect.r, 1);
  assert.match(perfect.reason, /perfect/);
});

test("route comparison uses eligible routes and the selected top count", () => {
  const routes = [{hot: true, mean: 10}, {hot: true, mean: 8}, {hot: false, mean: 4}, {hot: false, mean: 2}];
  assert.deepEqual(routeInference(routes, 2), {
    hotCount: 2, otherCount: 2, hotMean: 9, otherMean: 3,
    topCount: 2, topHotCount: 2, expected: 1
  });
  assert.match(routeInference(routes.slice(0, 2), 2).reason, /Both/);
});

test("route interval is available only for sufficiently large groups", () => {
  const routes = Array.from({length: 60}, (_, i) => ({hot: i < 30, mean: i < 30 ? 10 : 4}));
  const result = routeInference(routes, 20);
  assert.equal(result.lower, 6);
  assert.equal(result.upper, 6);
  assert.equal(routeInference(routes.slice(0, 31), 20).lower, undefined);
});
