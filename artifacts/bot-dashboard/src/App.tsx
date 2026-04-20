import { useEffect, useState } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const queryClient = new QueryClient();

function useBotStatus() {
  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    fetch("/api/healthz")
      .then((r) => (r.ok ? setStatus("online") : setStatus("offline")))
      .catch(() => setStatus("offline"));
  }, []);

  return status;
}

function StatusDot({ status }: { status: "checking" | "online" | "offline" }) {
  const colors = {
    checking: "bg-yellow-400 animate-pulse",
    online: "bg-green-400",
    offline: "bg-red-500",
  };
  const labels = { checking: "Checking...", online: "Online", offline: "Offline" };
  return (
    <span className="flex items-center gap-2 text-sm font-medium">
      <span className={`w-2.5 h-2.5 rounded-full ${colors[status]}`} />
      <span className={status === "online" ? "text-green-400" : status === "offline" ? "text-red-400" : "text-yellow-400"}>
        {labels[status]}
      </span>
    </span>
  );
}

function Feature({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5 flex gap-4 items-start">
      <span className="text-2xl">{icon}</span>
      <div>
        <p className="font-semibold text-white">{title}</p>
        <p className="text-sm text-slate-400 mt-0.5">{desc}</p>
      </div>
    </div>
  );
}

function Level({ n, bet, note }: { n: number; bet: string; note: string }) {
  const emojis = ["1️⃣", "2️⃣", "3️⃣", "4️⃣"];
  return (
    <div className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0">
      <span className="text-lg">{emojis[n - 1]}</span>
      <span className="font-medium text-white">Level {n}</span>
      <span className="ml-auto text-sm text-slate-400">{bet}</span>
      <span className="text-xs text-slate-500 hidden sm:inline">{note}</span>
    </div>
  );
}

function Home() {
  const status = useBotStatus();

  return (
    <div className="min-h-screen bg-[#0d0f17] text-white font-sans">
      <div className="max-w-2xl mx-auto px-4 py-12 space-y-10">

        {/* Header */}
        <div className="text-center space-y-3">
          <div className="text-5xl mb-2">🔮</div>
          <h1 className="text-3xl font-bold tracking-tight">Wingo Prediction Bot</h1>
          <p className="text-slate-400 text-sm">1-Min colour & size predictor with 4-level Martingale recovery</p>
          <div className="flex justify-center pt-1">
            <StatusDot status={status} />
          </div>
        </div>

        {/* CTA */}
        <div className="bg-gradient-to-r from-violet-600/30 to-blue-600/30 border border-violet-500/30 rounded-2xl p-6 text-center space-y-3">
          <p className="text-slate-300 text-sm">Open the bot on Telegram to start predicting</p>
          <a
            href="https://t.me/Onlyspecificuser_bot"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block bg-violet-600 hover:bg-violet-500 transition-colors text-white font-semibold px-6 py-2.5 rounded-lg text-sm"
          >
            Open on Telegram →
          </a>
        </div>

        {/* Features */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-200">Features</h2>
          <div className="grid gap-3">
            <Feature icon="📏" title="Size Prediction" desc="Predicts Big or Small using streak, alternating pattern, and frequency analysis." />
            <Feature icon="🎨" title="Colour Prediction" desc="Predicts Red, Green, or Violet using 20-round frequency and streak analysis." />
            <Feature icon="🏆" title="Size-Win Martingale" desc="Win = Size correct. 4-level recovery cycle: 1× → 2× → 4× → 8× base bet." />
            <Feature icon="🤖" title="Auto-Detection" desc="Termux bridge polls BDGWin API every 20s and posts results automatically." />
            <Feature icon="📊" title="Stats & Accuracy" desc="Per-level size and colour win rates, streak tracking, and estimated P&L." />
          </div>
        </div>

        {/* Martingale Plan */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-200">Martingale Bet Plan</h2>
          <div className="bg-white/5 border border-white/10 rounded-xl px-5 py-2 divide-y divide-white/5">
            <Level n={1} bet="Base bet (1×)" note="First round" />
            <Level n={2} bet="2× base" note="If L1 size lost" />
            <Level n={3} bet="4× base" note="If L2 size lost" />
            <Level n={4} bet="8× base" note="Final recovery" />
          </div>
          <p className="text-xs text-slate-500 text-center">Cycle resets to Level 1 when size prediction wins</p>
        </div>

        {/* Quick Start */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-200">Quick Start</h2>
          <ol className="space-y-2 text-sm text-slate-400 list-decimal list-inside">
            <li>Open the bot on Telegram and tap <span className="text-white font-medium">💰 Set Bet</span></li>
            <li>Tap <span className="text-white font-medium">🔮 Predict</span> before each round</li>
            <li>Place the predicted <strong>Size</strong> (Big/Small) on your platform</li>
            <li>Tap <span className="text-white font-medium">✅ Enter Result</span> when the round ends</li>
            <li>For auto results, set up the <span className="text-white font-medium">📱 Termux Bridge</span></li>
          </ol>
        </div>

        <p className="text-center text-xs text-slate-600">
          Prediction bot · Powered by pattern analysis · Not financial advice
        </p>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Switch>
          <Route path="/" component={Home} />
        </Switch>
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
