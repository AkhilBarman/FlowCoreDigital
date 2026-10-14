import fs from "node:fs";
import path from "node:path";

/**
 * Self-Evolving Agent Knowledge Sync Script
 * 
 * Scans the FlowCore codebase (Prisma models, API routes, library files)
 * and generates/verifies the codebase manifest to ensure Agent Knowledge Files
 * are always 100% synchronized with the active codebase.
 */

const ROOT_DIR = process.cwd();
const PRISMA_SCHEMA_PATH = path.join(ROOT_DIR, "prisma", "schema.prisma");
const API_DIR = path.join(ROOT_DIR, "src", "app", "api");
const LIB_DIR = path.join(ROOT_DIR, "src", "lib");
const AGENTS_MD_PATH = path.join(ROOT_DIR, "AGENTS.md");
const BLUEPRINT_PATH = path.join(ROOT_DIR, ".agents", "rules", "03-codebase-blueprint.md");

interface CodebaseManifest {
  scannedAt: string;
  prisma: {
    models: string[];
    enums: string[];
  };
  apiRoutes: {
    route: string;
    filePath: string;
    methods: string[];
  }[];
  libModules: {
    name: string;
    fileName: string;
  }[];
}

function extractPrismaElements(): { models: string[]; enums: string[] } {
  if (!fs.existsSync(PRISMA_SCHEMA_PATH)) {
    return { models: [], enums: [] };
  }
  const content = fs.readFileSync(PRISMA_SCHEMA_PATH, "utf-8");
  const models: string[] = [];
  const enums: string[] = [];

  const modelRegex = /^model\s+([A-Za-z0-9_]+)\s*\{/gm;
  let match: RegExpExecArray | null;
  while ((match = modelRegex.exec(content)) !== null) {
    models.push(match[1]);
  }

  const enumRegex = /^enum\s+([A-Za-z0-9_]+)\s*\{/gm;
  while ((match = enumRegex.exec(content)) !== null) {
    enums.push(match[1]);
  }

  return { models, enums };
}

function discoverApiRoutes(dir: string, baseRoute = "/api"): CodebaseManifest["apiRoutes"] {
  const routes: CodebaseManifest["apiRoutes"] = [];
  if (!fs.existsSync(dir)) return routes;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      routes.push(...discoverApiRoutes(fullPath, `${baseRoute}/${entry.name}`));
    } else if (entry.isFile() && (entry.name === "route.ts" || entry.name === "route.js")) {
      const fileContent = fs.readFileSync(fullPath, "utf-8");
      const methods: string[] = [];
      const httpVerbs = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];
      for (const verb of httpVerbs) {
        const regex = new RegExp(`export\\s+(?:async\\s+)?function\\s+${verb}\\b`, "m");
        if (regex.test(fileContent)) {
          methods.push(verb);
        }
      }
      routes.push({
        route: baseRoute,
        filePath: path.relative(ROOT_DIR, fullPath).replace(/\\/g, "/"),
        methods,
      });
    }
  }
  return routes;
}

function discoverLibModules(): CodebaseManifest["libModules"] {
  const modules: CodebaseManifest["libModules"] = [];
  if (!fs.existsSync(LIB_DIR)) return modules;

  const entries = fs.readdirSync(LIB_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))) {
      modules.push({
        name: entry.name.replace(/\.(ts|tsx)$/, ""),
        fileName: entry.name,
      });
    }
  }
  return modules;
}

export function generateManifest(): CodebaseManifest {
  const prisma = extractPrismaElements();
  const apiRoutes = discoverApiRoutes(API_DIR);
  const libModules = discoverLibModules();

  return {
    scannedAt: new Date().toISOString(),
    prisma,
    apiRoutes,
    libModules,
  };
}

export function verifyKnowledgeBase(manifest: CodebaseManifest): { missingModels: string[]; missingRoutes: string[]; isSynced: boolean } {
  let agentsMdContent = "";
  if (fs.existsSync(AGENTS_MD_PATH)) {
    agentsMdContent = fs.readFileSync(AGENTS_MD_PATH, "utf-8");
  }

  const missingModels: string[] = [];
  for (const model of manifest.prisma.models) {
    if (!agentsMdContent.includes(model)) {
      missingModels.push(model);
    }
  }

  const missingRoutes: string[] = [];
  for (const r of manifest.apiRoutes) {
    // Normalise dynamic parameters like /api/leads/[id] to check
    const simpleRoute = r.route.replace(/\[\.\.\.?[^\]]+\]/g, "").replace(/\/$/, "");
    if (!agentsMdContent.includes(simpleRoute)) {
      missingRoutes.push(r.route);
    }
  }

  const isSynced = missingModels.length === 0 && missingRoutes.length === 0;
  return { missingModels, missingRoutes, isSynced };
}

function run() {
  console.log("🔍 Scanning FlowCore codebase for agent knowledge synchronization...");
  const manifest = generateManifest();

  console.log(`✓ Discovered ${manifest.prisma.models.length} Prisma models (${manifest.prisma.models.join(", ")})`);
  console.log(`✓ Discovered ${manifest.prisma.enums.length} Prisma enums`);
  console.log(`✓ Discovered ${manifest.apiRoutes.length} API endpoints`);
  console.log(`✓ Discovered ${manifest.libModules.length} core lib modules`);

  // Save manifest to .agents/manifest.json
  const manifestDir = path.join(ROOT_DIR, ".agents");
  if (!fs.existsSync(manifestDir)) {
    fs.mkdirSync(manifestDir, { recursive: true });
  }
  const manifestPath = path.join(manifestDir, "codebase-manifest.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`💾 Saved manifest to: ${path.relative(ROOT_DIR, manifestPath)}`);

  const verification = verifyKnowledgeBase(manifest);
  if (!verification.isSynced) {
    if (verification.missingModels.length > 0) {
      console.warn(`⚠️ Warning: Missing Prisma models in AGENTS.md: ${verification.missingModels.join(", ")}`);
    }
    if (verification.missingRoutes.length > 0) {
      console.warn(`⚠️ Warning: Missing API routes in AGENTS.md: ${verification.missingRoutes.join(", ")}`);
    }
    console.warn("👉 Please update AGENTS.md to maintain self-evolving agent synchronization.");
  } else {
    console.log("✨ All models and API routes are accurately documented in AGENTS.md! Knowledge base is healthy.");
  }
}

if (process.argv[1] && process.argv[1].includes("sync-agent-knowledge")) {
  run();
}
