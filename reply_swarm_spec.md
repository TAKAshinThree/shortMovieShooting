# Reply Swarm Spec (60s Vertical Shooter)

## 1) Parameter JSON (initial balance)

```json
{
  "battle": {
    "durationSec": 60,
    "phaseWeights": [
      { "fromSec": 0, "toSec": 20, "spawnRateScale": 0.5 },
      { "fromSec": 20, "toSec": 40, "spawnRateScale": 0.8 },
      { "fromSec": 40, "toSec": 60, "spawnRateScale": 1.0 }
    ]
  },
  "replyFighters": {
    "enemy": {
      "maxUnits": 10,
      "countFormula": "min(10, floor(sqrt(replies)))",
      "basePower": 1.0,
      "perUnitMultiplierFormula": "1 + min(0.5, log2(replies+1)*0.08)",
      "stats": {
        "hp": 100,
        "atk": 10,
        "bulletSpeed": 8.0,
        "fireIntervalSec": 1.0
      }
    },
    "ally": {
      "maxUnits": 6,
      "countFormula": "min(6, floor(sqrt(replies)))",
      "basePower": 0.78,
      "perUnitMultiplierFormula": "1 + min(0.35, log2(replies+1)*0.06)",
      "statsScaleVsEnemy": {
        "hp": 0.85,
        "atk": 0.80,
        "bulletSpeed": 0.90,
        "fireIntervalSec": 1.10
      }
    }
  },
  "caps": {
    "maxTotalSwarmPowerScale": 2.5,
    "minUnitsWhenRepliesPositive": 1
  }
}
```

## 2) TypeScript pseudo-code

```ts
type Side = "ally" | "enemy";

interface UnitStats {
  hp: number;
  atk: number;
  bulletSpeed: number;
  fireIntervalSec: number;
}

interface SwarmResult {
  side: Side;
  replies: number;
  count: number;
  perUnitPower: number;
  totalPower: number;
  unitStats: UnitStats;
}

const ENEMY_BASE: UnitStats = {
  hp: 100,
  atk: 10,
  bulletSpeed: 8.0,
  fireIntervalSec: 1.0,
};

const ALLY_SCALE = {
  hp: 0.85,
  atk: 0.80,
  bulletSpeed: 0.90,
  fireIntervalSec: 1.10,
};

function log2(x: number): number {
  return Math.log(x) / Math.log(2);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function spawnCount(side: Side, replies: number): number {
  const cap = side === "enemy" ? 10 : 6;
  if (replies <= 0) return 0;
  return clamp(Math.floor(Math.sqrt(replies)), 1, cap);
}

function perUnitPower(side: Side, replies: number): number {
  const r = Math.max(0, replies);
  if (side === "enemy") {
    return 1.0 * (1 + Math.min(0.5, log2(r + 1) * 0.08));
  }
  return 0.78 * (1 + Math.min(0.35, log2(r + 1) * 0.06));
}

function unitStats(side: Side): UnitStats {
  if (side === "enemy") return { ...ENEMY_BASE };
  return {
    hp: Math.round(ENEMY_BASE.hp * ALLY_SCALE.hp),
    atk: Math.round(ENEMY_BASE.atk * ALLY_SCALE.atk),
    bulletSpeed: ENEMY_BASE.bulletSpeed * ALLY_SCALE.bulletSpeed,
    fireIntervalSec: ENEMY_BASE.fireIntervalSec * ALLY_SCALE.fireIntervalSec,
  };
}

function buildSwarm(side: Side, replies: number): SwarmResult {
  const count = spawnCount(side, replies);
  const pup = perUnitPower(side, replies);
  const rawPower = count * pup;
  const totalPower = Math.min(rawPower, count * 2.5); // optional anti-inflation cap

  return {
    side,
    replies,
    count,
    perUnitPower: pup,
    totalPower,
    unitStats: unitStats(side),
  };
}

function phaseSpawnRateScale(elapsedSec: number): number {
  if (elapsedSec < 20) return 0.5;
  if (elapsedSec < 40) return 0.8;
  return 1.0;
}
```

## 3) Unity C# pseudo-code

```csharp
using UnityEngine;

public enum Side { Ally, Enemy }

[System.Serializable]
public class UnitStats {
    public int hp;
    public int atk;
    public float bulletSpeed;
    public float fireIntervalSec;
}

public class ReplySwarmCalculator {
    private static readonly UnitStats EnemyBase = new UnitStats {
        hp = 100, atk = 10, bulletSpeed = 8.0f, fireIntervalSec = 1.0f
    };

    private const float AllyBasePower = 0.78f;

    private static float Log2(float x) {
        return Mathf.Log(x, 2f);
    }

    public static int SpawnCount(Side side, int replies) {
        if (replies <= 0) return 0;
        int cap = side == Side.Enemy ? 10 : 6;
        int c = Mathf.FloorToInt(Mathf.Sqrt(replies));
        return Mathf.Clamp(c, 1, cap);
    }

    public static float PerUnitPower(Side side, int replies) {
        float r = Mathf.Max(0, replies);
        if (side == Side.Enemy) {
            return 1.0f * (1.0f + Mathf.Min(0.5f, Log2(r + 1f) * 0.08f));
        }
        return AllyBasePower * (1.0f + Mathf.Min(0.35f, Log2(r + 1f) * 0.06f));
    }

    public static UnitStats BuildUnitStats(Side side) {
        if (side == Side.Enemy) return new UnitStats {
            hp = EnemyBase.hp,
            atk = EnemyBase.atk,
            bulletSpeed = EnemyBase.bulletSpeed,
            fireIntervalSec = EnemyBase.fireIntervalSec
        };

        return new UnitStats {
            hp = Mathf.RoundToInt(EnemyBase.hp * 0.85f),
            atk = Mathf.RoundToInt(EnemyBase.atk * 0.80f),
            bulletSpeed = EnemyBase.bulletSpeed * 0.90f,
            fireIntervalSec = EnemyBase.fireIntervalSec * 1.10f
        };
    }

    public static float PhaseSpawnRateScale(float elapsedSec) {
        if (elapsedSec < 20f) return 0.5f;
        if (elapsedSec < 40f) return 0.8f;
        return 1.0f;
    }
}
```

## 4) Implementation notes

- If API values are delayed, keep the last valid reply count and smooth changes over 1-2 seconds.
- Recompute swarm only every 5 seconds during a match, not every frame.
- Keep ally swarm slightly weaker overall to preserve challenge.
