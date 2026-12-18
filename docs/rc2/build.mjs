// Render connected copy with a loopback fixture only. No production configuration.
import { build } from "vite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const out = mkdtempSync(join(tmpdir(), "rc2-"));
for (const presentation of ["fixture", "disclosure"]) {
  await build({
    logLevel: "error",
    define: {
      "import.meta.env.VITE_ASSESSMENT_TRANSPORT": '"fixture"',
      "import.meta.env.VITE_ASSESSMENT_ENDPOINT": "undefined",
      "import.meta.env.VITE_ASSESSMENT_DISABLED": "undefined",
    },
    build: { outDir: join(out, presentation) },
    plugins: presentation === "fixture" ? [] : [{
      name: "synthetic-disclosure",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith(".prototype/index.tsx")) {
          return code.replace(
            "<AssessmentPage {...binding} />",
            '<AssessmentPage {...binding} mode="production" />',
          );
        }
      },
    }],
  });
}
console.log(out);
