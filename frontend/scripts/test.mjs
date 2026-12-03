// En Windows, VS Code puede abrir la terminal con "c:" en minúscula; Vitest
// duplica entonces sus módulos y no encuentra las pruebas. Se normaliza a "C:".
import { spawnSync } from "node:child_process";
import process from "node:process";

const cwd = process
  .cwd()
  .replace(/^[a-z](?=:)/, (letter) => letter.toUpperCase());

const { status } = spawnSync(
  process.execPath,
  ["node_modules/vitest/vitest.mjs", "run", ...process.argv.slice(2)],
  { cwd, stdio: "inherit" },
);

process.exit(status ?? 1);