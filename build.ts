import { $ } from "bun";
import { cp } from "node:fs/promises";
import { homepage, repository, version } from "./package.json";

console.log(`🐰 🏗️  Building workspace packages v${version}...`);

const outputDir = "./dist";
console.log(`🐰 🧹 Cleanup of old ${outputDir} content...`);
await $`rm -rf ${outputDir}`;

const buildPackage = async (pkgName: string, entrypoint: string, hasBrowser: boolean = false) => {
  const pkgFileName = pkgName.split("/").pop()!;
  const pkgOutputDir = `${outputDir}/${pkgFileName}`;
  const sharedConfig = {
    entrypoints: [entrypoint],
    outdir: pkgOutputDir,
    minify: true,
    external: ["lit", "@lao-tseu-is-alive/geom-2d-core"],
    sourcemap: "external" as const,
  };

  console.log(`🐰 📦 Generating bundles for ${pkgName}...`);
  const builds = [
    await Bun.build({ ...sharedConfig, format: "esm", naming: `${pkgFileName}.esm.js` }),
    await Bun.build({ ...sharedConfig, format: "cjs", naming: `${pkgFileName}.cjs.js` }),
  ];
  if (hasBrowser) {
    builds.push(await Bun.build({
      ...sharedConfig,
      entrypoints: [entrypoint.replace("index.ts", "browser.ts")],
      format: "iife",
      naming: `${pkgFileName}.umd.js`,
    }));
  }
  await Promise.all(builds);
};

await buildPackage("@lao-tseu-is-alive/geom-2d-core", "./packages/geom-2d-core/src/index.ts", true);
await buildPackage("@lao-tseu-is-alive/geom-2d-drawing", "./packages/geom-2d-drawing/src/index.ts", false);
await buildPackage("@lao-tseu-is-alive/geom-2d-ui", "./packages/geom-2d-ui/src/index.ts", false);

console.log("🐰 ✅ Bundles successfully generated !");
console.log("🐰 🎓 Generating Type Definitions...");
// Generate type declarations using tsc
await $`bun x tsc --project tsconfig.json --noEmit false --declaration --emitDeclarationOnly --outDir ${outputDir}/types`;

const coreName = "@lao-tseu-is-alive/geom-2d-core";
const packages = ["geom-2d-core", "geom-2d-drawing", "geom-2d-ui"];
const core = await Bun.file("./packages/geom-2d-core/package.json").json();

for (const name of packages) {
  const manifest = await Bun.file(`./packages/${name}/package.json`).json();
  const packageDir = `${outputDir}/${name}`;
  const entry = `./${name}.esm.js`;
  const types = "./types/index.d.ts";
  if (manifest.peerDependencies?.[coreName] === "workspace:*") {
    manifest.peerDependencies[coreName] = core.version;
  }

  await cp(`${outputDir}/types/packages/${name}/src`, `${packageDir}/types`, { recursive: true });
  await cp("LICENSE", `${packageDir}/LICENSE`);
  await cp(`packages/${name}/README.md`, `${packageDir}/README.md`);
  await Bun.write(`${packageDir}/package.json`, JSON.stringify({
    ...manifest,
    homepage,
    repository: { ...repository, url: `git+${repository.url}`, directory: `packages/${name}` },
    license: "GPL-3.0-only",
    main: entry,
    types,
    exports: { ".": { types, default: entry } },
    files: [`${name}.esm.js`, `${name}.esm.js.map`, "types",
      ...(name === "geom-2d-core" ? [`${name}.umd.js`, `${name}.umd.js.map`] : [])],
  }, null, 2) + "\n");
}

console.log("🐰 ✅ Build complete!");
