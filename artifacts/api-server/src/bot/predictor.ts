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
    return streak && streak.len >= 2 ? antiSize(lastSize) : lastSize;
  }

  const streak = getSizeStreak(results)!;

  if (streak.len >= 4) return antiSize(lastSize);

  if (detectSizeAlternating(results)) return antiSize(lastSize);

  if (streak.len === 3) return antiSize(lastSize);

  if (streak.len === 2) return antiSize(lastSize);

  const last20 = results.slice(-20);
  const bigCnt = last20.filter((r) => r.size === "Big").length;
  const smallCnt = last20.length - bigCnt;
  const diff = Math.abs(bigCnt - smallCnt);

  if (diff >= 4) {
    return bigCnt < smallCnt ? "Big" : "Small";
  }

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

export function buildRecentResults(cachedNumbers: number[]): WingoResult[] {
  return cachedNumbers.map((n) => getWingoResult(n));
}
