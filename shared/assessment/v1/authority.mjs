import * as legacy from "../../intelligence/v0.1.2/validate.mjs";
import * as current from "../../intelligence/v0.1.3/validate.mjs";
import oldSchema from "../../intelligence/v0.1.2/output.schema.json" with { type: "json" };
import newSchema from "../../intelligence/v0.1.3/output.schema.json" with { type: "json" };
import manifest from "./integration.json" with { type: "json" };
import { validateResponse } from "./rc3.mjs";
import { intelligenceInput } from "./ranges.mjs";
import * as ranges from "../../intelligence/v0.1.4/validate.mjs";
import rangeSchema from "../../intelligence/v0.1.4/output.schema.json" with { type: "json" };
import { ContractError } from "./contracts.mjs";

export function binding(version) {
  if (version === "0.1.4")
    return {
      ...ranges,
      schema: rangeSchema,
      artifacts: manifest.runtime[version],
    };
  if (version === "0.1.2") {
    return {
      ...legacy,
      schema: oldSchema,
      artifacts: manifest.runtime[version],
    };
  }
  if (version === "0.1.3") {
    return {
      ...current,
      schema: newSchema,
      artifacts: manifest.runtime[version],
    };
  }
  throw new ContractError("UNSUPPORTED_VERSION");
}

export function validatedResponse(response, prepared) {
  const { schema, validate } = binding(prepared.request.contractVersion);
  const { evidence } = intelligenceInput(prepared);
  return validateResponse(
    response,
    prepared,
    (value) => validate(value, schema, evidence).length === 0,
  );
}
