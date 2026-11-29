import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Direction C theme consistency sweep.
 *
 * The dark-first rollout kept ~40 call sites authored against a light canvas:
 * literal white materials, white scrims and a second (blue) accent. These
 * assertions scan the real sources and token sheet so a reintroduced
 * `bg-white/60`, `ring-white/60`, `fill-yellow-500` or blue `--primary-*` step
 * fails here instead of showing up as a light card on the dark canvas.
 */

const ROOT = process.cwd();
const CSS = readFileSync(path.join(ROOT, "app", "globals.css"), "utf8");

type Declarations = Record<string, string>;

/** Return the contents of the block whose `{` follows `from`. */
function braceBlock(source: string, from: number): string {
  const open = source.indexOf("{", from);
  if (open === -1) throw new Error("Expected a CSS block to open");

  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === "{") depth += 1;
    if (source[i] === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(open + 1, i);
    }
  }

  throw new Error("Unterminated CSS block");
}

/** Extract a top-level block by selector. */
function block(source: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(`^[\\t ]*${escaped}[\\t ]*\\{`, "m"));
  if (!match || match.index === undefined) {
    throw new Error(`CSS block "${selector}" not found`);
  }
  return braceBlock(source, match.index);
}

/** Extract an at-rule block, e.g. `prefers-color-scheme: light`. */
function mediaBlock(source: string, query: string): string {
  const match = source.match(
    new RegExp(`@media\\s*\\(\\s*${query}\\s*\\)\\s*\\{`),
  );
  if (!match || match.index === undefined) {
    throw new Error(`@media (${query}) not found`);
  }
  return braceBlock(source, match.index);
}

/** Flatten `property: value` declarations, dropping comments. */
function declarations(source: string): Declarations {
  const result: Declarations = {};
  for (const chunk of source.split(";")) {
    const declaration = chunk.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    const separator = declaration.indexOf(":");
    if (separator === -1) continue;
    result[declaration.slice(0, separator).trim()] = declaration
      .slice(separator + 1)
      .trim();
  }
  return result;
}

const root = declarations(block(CSS, ":root"));
const dark = declarations(block(CSS, ".dark"));
const light = declarations(
  block(mediaBlock(CSS, "prefers-color-scheme:\\s*light"), ":root:not(.dark)"),
);
const theme = declarations(block(CSS, "@theme inline"));
const normalize = (value: string) => value.replace(/\s+/g, "").toLowerCase();

/* ------------------------------------------------------------------------- *
 * Source scan: no literal white materials, washed scrims or off-palette hues.
 * ------------------------------------------------------------------------- */

/** Exempt: Recharts stroke internals are not theme materials. */
const EXEMPT_FILES = new Set(["components/ui/chart.tsx"]);

const FORBIDDEN = [
  // Literal white materials on the dark canvas.
  { label: "bg-white/", pattern: /bg-white\// },
  { label: "bare bg-white", pattern: /\bbg-white\b/ },
  { label: "border-white/", pattern: /border-white\// },
  { label: "hover:bg-white", pattern: /hover:bg-white/ },
  { label: "ring-white/", pattern: /ring-white\// },
  { label: "text-white", pattern: /text-white/ },
  // White scrims: --font-color-primary is near-white in dark.
  { label: "bg-gray-primary/2*", pattern: /bg-gray-primary\/2/ },
  { label: "bg-gray-primary/3*", pattern: /bg-gray-primary\/3/ },
  // Second accent: stars and retired Tailwind hues.
  { label: "fill-yellow-", pattern: /fill-yellow-/ },
  { label: "text-yellow-", pattern: /text-yellow-/ },
  { label: "bg-slate-", pattern: /bg-slate-/ },
  { label: "text-slate-", pattern: /text-slate-/ },
  { label: "bg-zinc-", pattern: /bg-zinc-/ },
  { label: "bg-neutral-", pattern: /bg-neutral-/ },
  { label: "bg-blue-", pattern: /bg-blue-/ },
  { label: "text-blue-", pattern: /text-blue-/ },
  { label: "bg-indigo-", pattern: /bg-indigo-/ },
  { label: "bg-violet-", pattern: /bg-violet-/ },
  { label: "bg-purple-", pattern: /bg-purple-/ },
];

/** The retired blue accent must not come back as a `-primary` utility. */
const RETIRED_PRIMARY_UTILITY = /\b(?:bg|text|border|fill|ring)-primary(?![\w-])/;

function collectTsx(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(path.join(ROOT, dir), {
    withFileTypes: true,
  })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const relative = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      collectTsx(relative, files);
    } else if (entry.name.endsWith(".tsx") && !entry.name.includes(".test.")) {
      files.push(relative);
    }
  }
  return files;
}

const SOURCES = ["app", "components", "features"].flatMap((dir) =>
  collectTsx(dir),
);

function offendersFor(matches: (line: string) => boolean): string[] {
  return SOURCES.filter((file) => !EXEMPT_FILES.has(file)).flatMap((file) => {
    const source = readFileSync(path.join(ROOT, file), "utf8");
    return source
      .split("\n")
      .map((line, index) => ({ line, number: index + 1 }))
      .filter(({ line }) => matches(line.replace(/print:bg-white\b/g, "")))
      .map(({ line, number }) => `${file}:${number} ${line.trim()}`);
  });
}

describe("theme consistency sweep", () => {
  it("keeps the plan documented for future sweeps", () => {
    expect(SOURCES.length).toBeGreaterThan(0);
    expect(EXEMPT_FILES.has("components/ui/chart.tsx")).toBe(true);
  });

  it("uses no literal white materials on the dark canvas", () => {
    const offenders = offendersFor((line) =>
      FORBIDDEN.some(({ pattern }) => pattern.test(line)),
    );

    expect(offenders, `Literal white materials:\n${offenders.join("\n")}`).toEqual(
      [],
    );
  });

  it("uses no retired blue primary utilities", () => {
    const offenders = offendersFor((line) =>
      RETIRED_PRIMARY_UTILITY.test(line),
    );

    expect(offenders, `Retired primary utilities:\n${offenders.join("\n")}`).toEqual(
      [],
    );
  });
});

/* ------------------------------------------------------------------------- *
 * Tokens: one lime accent, lime/olive focus ring, dark scrim.
 * ------------------------------------------------------------------------- */

/** Direction C lime ramp, dark (also duplicated in `.dark`). */
const DARK_PRIMARY_RAMP = {
  "--primary-50": "#16210f",
  "--primary-100": "#1d2b14",
  "--primary-200": "#26381a",
  "--primary-300": "#35501f",
  "--primary-400": "#4a6b24",
  "--primary-500": "#6d932f",
  "--primary-600": "#98c447",
  "--primary-700": "#ccf381",
  "--primary-800": "#d8fa9a",
  "--primary-900": "#e9ffc0",
} as const;

/** Direction C lime ramp, light fallback. */
const LIGHT_PRIMARY_RAMP = {
  "--primary-50": "#f2f8e7",
  "--primary-100": "#e6f3d3",
  "--primary-200": "#d6eab8",
  "--primary-300": "#c3de97",
  "--primary-400": "#a8c96e",
  "--primary-500": "#7fa32e",
  "--primary-600": "#6a8a25",
  "--primary-700": "#58731c",
  "--primary-800": "#47600f",
  "--primary-900": "#3a4f0a",
} as const;

/** The retired blue ramp + ring values. None may survive. */
const LEGACY_BLUE_HEXES = [
  "#e8f4f8",
  "#d1e7dd",
  "#b8dbd9",
  "#9ecfda",
  "#7fc2e2",
  "#5ba4d6",
  "#4682c8",
  "#3561b5",
  "#254294",
  "#172a68",
] as const;

/** Residual blue values outside the ramp: light accent tint and backdrop. */
const RESIDUAL_BLUE = [
  "#e9f3ff",
  "#1b4a7a",
  "#4682c8",
  "#7fc2e2",
  "rgba(70, 130, 200",
] as const;

describe("Direction C accent tokens", () => {
  it("pins the focus ring to the lime/olive accent pair", () => {
    expect(normalize(root["--ring"])).toBe("#ccf381");
    expect(normalize(dark["--ring"])).toBe("#ccf381");
    expect(normalize(light["--ring"])).toBe("#58731c");
  });

  it("upgrades the ring through light-dark() in browsers that support it", () => {
    expect(CSS).toContain("--ring: light-dark(#58731c, #ccf381)");
  });

  it("resolves the primary aliases to the single action colour", () => {
    expect(root["--primary"]).toBe("var(--action)");
    expect(root["--primary-foreground"]).toBe("var(--action-foreground)");
  });

  it("replaces the blue primary ramp with the dark lime ramp", () => {
    for (const [token, value] of Object.entries(DARK_PRIMARY_RAMP)) {
      expect(root[token], `${token} in :root`).toBe(value);
    }
  });

  it("keeps the dark ramp self-contained in .dark", () => {
    for (const [token, value] of Object.entries(DARK_PRIMARY_RAMP)) {
      expect(dark[token], `${token} in .dark`).toBe(value);
    }
  });

  it("provides the light lime ramp in the OS-light fallback", () => {
    for (const [token, value] of Object.entries(LIGHT_PRIMARY_RAMP)) {
      expect(light[token], `${token} in light fallback`).toBe(value);
    }
  });

  it("retires every legacy blue step from the sheet", () => {
    const withoutComments = CSS.replace(/\/\*[\s\S]*?\*\//g, "").toLowerCase();
    const survivors = LEGACY_BLUE_HEXES.filter((hex) =>
      withoutComments.includes(hex),
    );

    expect(survivors, `Legacy blue hexes: ${survivors.join(", ")}`).toEqual([]);
  });

  it("retires every residual blue value from the sheet", () => {
    const withoutComments = CSS.replace(/\/\*[\s\S]*?\*\//g, "").toLowerCase();
    const survivors = RESIDUAL_BLUE.filter((value) =>
      withoutComments.includes(value),
    );

    expect(survivors, `Residual blue values: ${survivors.join(", ")}`).toEqual(
      [],
    );
  });

  it("keeps the light accent in the lime family", () => {
    expect(normalize(light["--accent"])).toBe("rgba(204,243,129,0.18)");
    expect(normalize(light["--accent-foreground"])).toBe("#58731c");

    // The progressive-enhancement block upgrades to the same light values.
    expect(CSS).toContain(
      "--accent: light-dark(rgba(204, 243, 129, 0.18), rgba(204, 243, 129, 0.12))",
    );
    expect(CSS).toContain(
      "--accent-foreground: light-dark(#58731c, #ccf381)",
    );
  });

  it("defines the dark scrim on both canvas scopes and the light fallback", () => {
    expect(normalize(root["--scrim"])).toBe("rgba(4,10,8,0.6)");
    expect(normalize(dark["--scrim"])).toBe("rgba(4,10,8,0.6)");
    expect(normalize(light["--scrim"])).toBe("rgba(4,10,8,0.35)");
  });

  it("exposes the scrim as a Tailwind colour", () => {
    expect(theme["--color-scrim"]).toBe("var(--scrim)");
  });
});
