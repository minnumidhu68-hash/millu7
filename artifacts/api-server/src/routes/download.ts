import { Router } from "express";
import path from "path";

const router = Router();

router.get("/download/extension", (_req, res) => {
  const xpiPath = path.resolve(process.cwd(), "wingo-bot.xpi");
  res.setHeader("Content-Type", "application/x-xpinstall");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="wingo-bot-autodetect.xpi"'
  );
  res.sendFile(xpiPath);
});

router.get("/download/bridge", (_req, res) => {
  const scriptPath = path.resolve(process.cwd(), "bridge/wingo_bridge.py");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="wingo_bridge.py"'
  );
  res.sendFile(scriptPath);
});

export default router;
