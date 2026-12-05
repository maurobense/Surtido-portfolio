import assert from "node:assert/strict";
import test from "node:test";
import { roundToPurchaseUnit, splitIntoPurchaseUnits } from "./supplyPlanner";

test("redondea necesidades a presentaciones completas", () => {
  assert.equal(roundToPurchaseUnit(0.15, 0.9), 0.9);
  assert.equal(roundToPurchaseUnit(0.55, 0.4), 0.8);
  assert.equal(roundToPurchaseUnit(0.4, 0.4), 0.4);
});

test("reparte frescos sin fraccionar unidades de compra", () => {
  assert.deepEqual(splitIntoPurchaseUnits(0.8, 5, 0.4), [0.4, 0.4]);
  assert.deepEqual(splitIntoPurchaseUnits(1.8, 3, 0.9), [0.9, 0.9]);
  assert.deepEqual(splitIntoPurchaseUnits(0.9, 5, 0.9), [0.9]);
});
