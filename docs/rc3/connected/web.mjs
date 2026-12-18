// Build a private staging directory. An ordinary Vite build keeps the empty allowlist.
import { build } from "vite";
import { readFileSync, realpathSync, mkdirSync } from "node:fs";
import { resolve, sep } from "node:path";
import { resolveTransport } from "../../../src/68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentTransport.mjs";
const [, , pinFile, destination] = process.argv;
const pin = realpathSync(pinFile);
const inside = (p) => p === process.cwd() || p.startsWith(process.cwd() + sep);
if (inside(pin))
  throw Error("Use an independently reviewed pin outside the checkout");
const { endpoint, origin } = JSON.parse(readFileSync(pin, "utf8"));
const {
  VITE_ASSESSMENT_TRANSPORT: mode,
  VITE_ASSESSMENT_ENDPOINT: url,
  VITE_ASSESSMENT_DISABLED: disabled,
} = process.env;
if (
  mode !== "production" ||
  disabled !== "false" ||
  url !== endpoint ||
  !resolveTransport({ endpoint, origin, mode, disabled }, [endpoint])
)
  throw Error("Unapproved assessment binding");
const outDir = resolve(destination);
mkdirSync(outDir);
if (inside(realpathSync(outDir)))
  throw Error("Use a new output directory outside the checkout");
let bound = false;
await build({
  envFile: false,
  build: { outDir },
  plugins: [
    {
      name: "reviewed-assessment-destination",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/components/assessmentTransport.mjs")) return;
        const marker = "const approvedEndpoints = Object.freeze([]);";
        if (code.split(marker).length !== 2)
          throw Error("Destination policy drift");
        bound = true;
        return code.replace(
          marker,
          `const approvedEndpoints = Object.freeze(window.location.origin === ${JSON.stringify(origin)} ? [${JSON.stringify(endpoint)}] : []);`,
        );
      },
      buildEnd(error) {
        if (!error && !bound) throw Error("Missing transport module");
      },
    },
  ],
});
