export const DEFAULT_CONFIG = {
  enemyMaxUnits: 10,
  allyMaxUnits: 6,
  enemyBasePower: 1.0,
  allyBasePower: 0.78,
  enemyPowerGrowth: 0.08,
  allyPowerGrowth: 0.06,
  enemyPowerCap: 0.5,
  allyPowerCap: 0.35,
  maxTotalSwarmPowerScale: 2.5,
  enemyBaseStats: {
    hp: 100,
    atk: 10,
    bulletSpeed: 8.0,
    fireIntervalSec: 1.0,
  },
  allyStatsScaleVsEnemy: {
    hp: 0.85,
    atk: 0.8,
    bulletSpeed: 0.9,
    fireIntervalSec: 1.1,
  },
};

export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function log2(x) {
  return Math.log(x) / Math.log(2);
}

export function spawnCount(side, replies, cfg = DEFAULT_CONFIG) {
  const normalized = Math.max(0, replies);
  if (normalized <= 0) return 0;
  const cap = side === "enemy" ? cfg.enemyMaxUnits : cfg.allyMaxUnits;
  return clamp(Math.floor(Math.sqrt(normalized)), 1, cap);
}

export function perUnitPower(side, replies, cfg = DEFAULT_CONFIG) {
  const normalized = Math.max(0, replies);
  if (side === "enemy") {
    return cfg.enemyBasePower * (1 + Math.min(cfg.enemyPowerCap, log2(normalized + 1) * cfg.enemyPowerGrowth));
  }
  return cfg.allyBasePower * (1 + Math.min(cfg.allyPowerCap, log2(normalized + 1) * cfg.allyPowerGrowth));
}

export function unitStats(side, cfg = DEFAULT_CONFIG) {
  if (side === "enemy") return { ...cfg.enemyBaseStats };
  return {
    hp: Math.round(cfg.enemyBaseStats.hp * cfg.allyStatsScaleVsEnemy.hp),
    atk: Math.round(cfg.enemyBaseStats.atk * cfg.allyStatsScaleVsEnemy.atk),
    bulletSpeed: cfg.enemyBaseStats.bulletSpeed * cfg.allyStatsScaleVsEnemy.bulletSpeed,
    fireIntervalSec: cfg.enemyBaseStats.fireIntervalSec * cfg.allyStatsScaleVsEnemy.fireIntervalSec,
  };
}

export function phaseSpawnRateScale(elapsedSec) {
  if (elapsedSec < 20) return 0.5;
  if (elapsedSec < 40) return 0.8;
  return 1.0;
}

export function buildSwarm(side, replies, cfg = DEFAULT_CONFIG) {
  const count = spawnCount(side, replies, cfg);
  const power = perUnitPower(side, replies, cfg);
  const rawPower = count * power;
  const totalPower = Math.min(rawPower, count * cfg.maxTotalSwarmPowerScale);

  return {
    side,
    replies,
    count,
    perUnitPower: power,
    totalPower,
    unitStats: unitStats(side, cfg),
  };
}
