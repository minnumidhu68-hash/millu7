import {
  WingoColor,
  WingoSize,
  WingoResult,
  getWingoResult,
  getColorFrequency,
  getNumbersForColor,
} from "./wingo.js";

export interface SinglePrediction {
  color: WingoColor;
  size: WingoSize;
  number: number;
  confidence: string;
  strategy: string;
}

function getCurrentStreak(results: WingoResult[]): {
  color: WingoColor;
  length: number;
} | null {
  if (results.length === 0) return null;
  const last = results[results.length - 1]!;
  const sc = last.mixedColors[0]!;
  let length = 1;
  for (let i = results.length - 2; i >= 0; i--) {
    if (results[i]!.mixedColors.includes(sc)) length++;
    else break;
  }
  return { color: sc, length };
}

function antiColor(c: WingoColor): WingoColor {
  if (c === "Red") return "Green";
  if (c === "Green") return "Red";
  return "Green";
}

function detectAlternating(results: WingoResult[]): boolean {
  if (results.length < 6) return false;
  const last6 = results.slice(-6).map((r) => r.mixedColors[0]!);
  for (let i = 0; i < 5; i++) {
    if (last6[i] === last6[i + 1]) return false;
  }
  return true;
}

function getSizeStreak(results: WingoResult[]): { size: WingoSize; len: number } | null {
  if (results.length === 0) return null;
  const lastSize = results[results.length - 1]!.size;
  let len = 1;
  for (let i = results.length - 2; i >= 0; i--) {
    if (results[i]!.size === lastSize) len++;
    else break;
  }
  return { size: lastSize, len };
}

function detectSizeAlternating(results: WingoResult[]): boolean {
  if (results.length < 6) return false;
  const last6 = results.slice(-6).map((r) => r.size);
  for (let i = 0; i < 5; i++) {
    if (last6[i] === last6[i + 1]) return false;
  }
  return true;
}

function predictSize(results: WingoResult[]): WingoSize {
  if (results.length === 0) return "Big";

  const lastSize = results[results.length - 1]!.size;
  const antiSize = (s: WingoSize): WingoSize => (s === "Big" ? "Small" : "Big");

  if (results.length < 3) {
    const streak = getSizeStreak(results);
    return streak && streak.len >= 2 ? antiSize(lastSize) : antiSize(lastSize);
  }

  const streak = getSizeStreak(results)!;

  // Strong streak — predict reversal
  if (streak.len >= 4) return antiSize(lastSize);

  // Alternating pattern — continue the flip
  if (detectSizeAlternating(results)) return antiSize(lastSize);

  // 3 in a row — reversal
  if (streak.len === 3) return antiSize(lastSize);

  // 2 in a row — reversal
  if (streak.len === 2) return antiSize(lastSize);

  // Streak of 1: look at last 5 results to find short-term trend
  const last5 = results.slice(-5);
  const last5Big = last5.filter((r) => r.size === "Big").length;
  const last5Small = last5.length - last5Big;

  // If last 5 are heavily skewed (4+), predict the underdue one
  if (last5Big >= 4) return "Small";
  if (last5Small >= 4) return "Big";

  // Otherwise just predict opposite of last result
  return antiSize(lastSize);
}

function bestNumberForColor(color: WingoColor, recentNums: number[]): number {
  const candidates = getNumbersForColor(color);
  const freq = new Map<number, number>();
  for (const n of candidates) freq.set(n, 0);
  for (const n of recentNums) {
    if (candidates.includes(n)) freq.set(n, (freq.get(n) ?? 0) + 1);
  }
  let leastFreq = Infinity;
  let pick = candidates[0]!;
  for (const [num, cnt] of freq.entries()) {
    if (cnt < leastFreq) {
      leastFreq = cnt;
      pick = num;
    }
  }
  return pick;
}

export function predictLevel1(results: WingoResult[]): SinglePrediction {
  const recentNums = results.map((r) => r.number);

  if (results.length === 0) {
    const color: WingoColor = Date.now() % 2 === 0 ? "Red" : "Green";
    const candidates = getNumbersForColor(color);
    const number = candidates[Math.floor(Math.random() * candidates.length)]!;
    return {
      color,
      size: "Big",
      number,
      confidence: "Low — enter results to improve predictions",
      strategy: "No history yet — enter results after each round to build patterns",
    };
  }

  if (results.length < 3) {
    const last = results[results.length - 1]!.mixedColors[0]!;
    const streak = getCurrentStreak(results);
    const color: WingoColor =
      streak && streak.length >= 2 ? antiColor(streak.color) : antiColor(last);
    return {
      color,
      size: predictSize(results),
      number: bestNumberForColor(color, recentNums),
      confidence: "Low — enter more results for better predictions",
      strategy:
        streak && streak.length >= 2
          ? `${streak.color} appeared twice — predicting reversal`
          : `Predict opposite of last result (${last})`,
    };
  }

  const freq20 = getColorFrequency(results.slice(-20));
  const streak = getCurrentStreak(results);
  const alternating = detectAlternating(results);
  const last = results[results.length - 1]!.mixedColors[0]!;

  if (streak && streak.length >= 4) {
    const color = antiColor(streak.color);
    return {
      color,
      size: predictSize(results),
      number: bestNumberForColor(color, recentNums),
      confidence: "Very High",
      strategy: `${streak.length}× ${streak.color} streak — strong reversal`,
    };
  }

  if (alternating) {
    const color = antiColor(last);
    return {
      color,
      size: predictSize(results),
      number: bestNumberForColor(color, recentNums),
      confidence: "High",
      strategy: "Alternating RGRG pattern — predict opposite",
    };
  }

  if (streak && streak.length === 3) {
    const color = antiColor(streak.color);
    return {
      color,
      size: predictSize(results),
      number: bestNumberForColor(color, recentNums),
      confidence: "High",
      strategy: `3× ${streak.color} in a row — reversal expected`,
    };
  }

  if (streak && streak.length === 2) {
    const color = antiColor(streak.color);
    return {
      color,
      size: predictSize(results),
      number: bestNumberForColor(color, recentNums),
      confidence: "Medium-High",
      strategy: `2× ${streak.color} — predict reversal`,
    };
  }

  const redCnt = freq20.Red;
  const greenCnt = freq20.Green;
  if (redCnt !== greenCnt) {
    const color: WingoColor = redCnt < greenCnt ? "Red" : "Green";
    return {
      color,
      size: predictSize(results),
      number: bestNumberForColor(color, recentNums),
      confidence: "Medium",
      strategy: `${color} is underdue (R:${redCnt} G:${greenCnt} in last 20)`,
    };
  }

  const color = antiColor(last);
  return {
    color,
    size: predictSize(results),
    number: bestNumberForColor(color, recentNums),
    confidence: "Medium",
    strategy: `Predict opposite of last result (${last})`,
  };
}

export function predictLevel2(
  results: WingoResult[],
  level1ActualColor: WingoColor
): SinglePrediction {
  const recentNums = results.map((r) => r.number);
  const streak = getCurrentStreak(results);

  let color: WingoColor;
  let strategy: string;

  if (streak && streak.length >= 3 && streak.color === level1ActualColor) {
    color = antiColor(level1ActualColor);
    strategy = `${level1ActualColor} lost Level 1 & now on ${streak.length}× streak — switching to ${color}`;
  } else {
    color = level1ActualColor;
    strategy = `Follow the winner: ${level1ActualColor} appeared in last round — repeat likely`;
  }

  return {
    color,
    size: predictSize(results),
    number: bestNumberForColor(color, recentNums),
    confidence: "High",
    strategy,
  };
}

export function predictLevel3(
  results: WingoResult[],
  level2ActualColor: WingoColor
): SinglePrediction {
  const recentNums = results.map((r) => r.number);
  const streak = getCurrentStreak(results);

  let color: WingoColor;
  let strategy: string;

  if (streak && streak.length >= 4) {
    color = antiColor(streak.color);
    strategy = `${streak.length}× ${streak.color} streak after 2 losses — STRONG reversal signal`;
  } else if (streak && streak.length >= 2 && streak.color === level2ActualColor) {
    color = antiColor(level2ActualColor);
    strategy = `${level2ActualColor} repeating (${streak.length}×) — switching for Level 3`;
  } else {
    color = level2ActualColor;
    strategy = `Follow Level 2 winner: ${level2ActualColor} — two-loss recovery`;
  }

  return {
    color,
    size: predictSize(results),
    number: bestNumberForColor(color, recentNums),
    confidence: "Very High",
    strategy,
  };
}

export function predictLevel4(
  results: WingoResult[],
  level3ActualColor: WingoColor
): SinglePrediction {
  const recentNums = results.map((r) => r.number);

  // ── SIZE: primary win condition — aggressive analysis ───────────────────────
  const last10 = results.slice(-10);
  const bigCnt10 = last10.filter((r) => r.size === "Big").length;
  const smallCnt10 = last10.length - bigCnt10;

  const last40 = results.slice(-40);
  const bigCnt40 = last40.filter((r) => r.size === "Big").length;
  const smallCnt40 = last40.length - bigCnt40;

  let size: WingoSize;
  let sizeStrategy: string;

  const sizeStreak = getSizeStreak(results);

  if (sizeStreak && sizeStreak.len >= 3) {
    size = sizeStreak.size === "Big" ? "Small" : "Big";
    sizeStrategy = `${sizeStreak.len}× ${sizeStreak.size} streak — reversal (Level 4)`;
  } else if (bigCnt10 >= 7) {
    size = "Small";
    sizeStrategy = `Big dominated last 10 (${bigCnt10}/10) — Small overdue`;
  } else if (smallCnt10 >= 7) {
    size = "Big";
    sizeStrategy = `Small dominated last 10 (${smallCnt10}/10) — Big overdue`;
  } else if (bigCnt40 > smallCnt40 + 5) {
    size = "Small";
    sizeStrategy = `Big heavy overall (${bigCnt40}B/${smallCnt40}S in 40) — Small likely`;
  } else if (smallCnt40 > bigCnt40 + 5) {
    size = "Big";
    sizeStrategy = `Small heavy overall (${smallCnt40}S/${bigCnt40}B in 40) — Big likely`;
  } else if (sizeStreak && sizeStreak.len >= 2) {
    size = sizeStreak.size === "Big" ? "Small" : "Big";
    sizeStrategy = `${sizeStreak.len}× ${sizeStreak.size} — reversal`;
  } else {
    const lastSize = results[results.length - 1]?.size ?? "Big";
    size = lastSize === "Big" ? "Small" : "Big";
    sizeStrategy = `Opposite of last result (final level)`;
  }

  // ── COLOUR: switch from Level 3 result ────────────────────────────────────
  const streak = getCurrentStreak(results);
  let color: WingoColor;
  let colorStrategy: string;

  if (streak && streak.length >= 4) {
    color = antiColor(streak.color);
    colorStrategy = `${streak.length}× ${streak.color} streak — strong switch`;
  } else if (streak && streak.length >= 2 && streak.color === level3ActualColor) {
    color = antiColor(level3ActualColor);
    colorStrategy = `${level3ActualColor} repeating — forced switch at Level 4`;
  } else {
    color = level3ActualColor;
    colorStrategy = `Follow Level 3 winner (${level3ActualColor})`;
  }

  return {
    color,
    size,
    number: bestNumberForColor(color, recentNums),
    confidence: "🔥 Maximum — Final Recovery Level",
    strategy: `${colorStrategy} | Size: ${sizeStrategy}`,
  };
}

export function buildRecentResults(cachedNumbers: number[]): WingoResult[] {
  return cachedNumbers.map((n) => getWingoResult(n));
}
