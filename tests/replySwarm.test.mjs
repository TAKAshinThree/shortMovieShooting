import assert from "node:assert/strict";
import {
  DEFAULT_CONFIG,
  buildSwarm,
  perUnitPower,
  phaseSpawnRateScale,
  spawnCount,
  unitStats,
} from "../src/replySwarm.mjs";

assert.equal(spawnCount("enemy", 0), 0);
assert.equal(spawnCount("ally", 1), 1);
assert.equal(spawnCount("ally", 9999), DEFAULT_CONFIG.allyMaxUnits);
assert.equal(spawnCount("enemy", 9999), DEFAULT_CONFIG.enemyMaxUnits);

assert.ok(perUnitPower("enemy", 100) > perUnitPower("ally", 100));

const ally = unitStats("ally");
const enemy = unitStats("enemy");
assert.ok(ally.atk < enemy.atk);
assert.ok(ally.hp < enemy.hp);

assert.equal(phaseSpawnRateScale(0), 0.5);
assert.equal(phaseSpawnRateScale(25), 0.8);
assert.equal(phaseSpawnRateScale(59.9), 1.0);

const swarm = buildSwarm("enemy", 400);
assert.equal(swarm.count, DEFAULT_CONFIG.enemyMaxUnits);
assert.ok(swarm.totalPower <= swarm.count * DEFAULT_CONFIG.maxTotalSwarmPowerScale);

console.log("replySwarm tests passed");
