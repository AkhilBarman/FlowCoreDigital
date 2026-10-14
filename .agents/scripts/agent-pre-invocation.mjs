// Hook handler for PreInvocation
process.stdin.resume();
let input = "";
process.stdin.on("data", (chunk) => {
  input += chunk;
});
process.stdin.on("end", () => {
  const output = {
    injectSteps: [
      {
        ephemeralMessage: "⚖️ AGENT LAW REMINDER (AGENTS.md): 1) Pre-Flight Check: Inspect target files & Prisma schema before editing. 2) Invariants: Enforce tenant isolation (where: { organizationId }) & AES-256-GCM encryption. 3) Zero-Regression: Run npx tsc --noEmit and npm test. 4) Self-Evolution: Run 'npm run agent:sync' and update AGENTS.md if models, routes, or libs are added/modified."
      }
    ]
  };
  process.stdout.write(JSON.stringify(output));
});
