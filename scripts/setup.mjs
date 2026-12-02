#!/usr/bin/env node
/**
 * One-shot setup for both apps: create .env files and push the SQLite
 * schemas. Run once, then `npm run dev:household` / `npm run dev:projects`.
 */
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";

const root = decodeURIComponent(new URL("..", import.meta.url).pathname);

for (const app of ["household", "projects"]) {
  const dir = `${root}/apps/${app}`;
  if (!existsSync(`${dir}/.env`)) {
    copyFileSync(`${dir}/.env.example`, `${dir}/.env`);
    console.log(`✔ ${app}: created .env`);
  }
  mkdirSync(`${dir}/db`, { recursive: true });
  execSync(
    `npx prisma db push --schema ../../skeleton/prisma/schema.prisma --skip-generate`,
    { cwd: dir, stdio: "inherit" },
  );
  console.log(`✔ ${app}: database ready`);
}
console.log("\nDone. Start the apps with:\n  npm run dev:household   (http://localhost:3100)\n  npm run dev:projects    (http://localhost:3200)");
