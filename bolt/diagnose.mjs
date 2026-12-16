export function explain(raw, s, evidence, message) {
  let envelope, output;
  try {
    envelope = s.v.strictParse(raw, 262144);
  } catch {
    return [{ stage: "provider-json", path: "$", condition: message }];
  }
  const index = envelope?.output?.findIndex?.((x) => x?.type === "message");
  const item = envelope?.output?.[index]?.content?.[0];
  if (
    envelope?.status !== "completed" ||
    !Array.isArray(envelope?.output) ||
    item?.type !== "output_text" ||
    message.startsWith("provider ") ||
    message === "unexpected output item"
  ) {
    return [
      {
        stage: "provider-envelope",
        path:
          envelope?.status !== "completed"
            ? "$.status"
            : index >= 0
              ? "$.output[" + index + "].content"
              : "$.output",
        condition: message,
      },
    ];
  }
  try {
    output = s.v.strictParse(item.text, 65536);
  } catch {
    return [
      {
        stage: "output-json",
        path: "$.output[" + index + "].content[0].text",
        condition: message,
      },
    ];
  }
  const errors = s.v.validate(output, s.schema, evidence);
  return errors.map((detail) => {
    const split = detail.indexOf(": ");
    const label = split < 0 ? "$" : detail.slice(0, split);
    const condition = split < 0 ? detail : detail.slice(split + 2);
    const paths = {
      constraint: "$.diagnosis.constraintEvidenceRefs",
      sequence: "$.sequence",
      disposition: "$.disposition",
      "solution IDs": "$.solutions",
      "diagnostic IDs": "$.diagnosis",
    };
    let path = label.startsWith("$")
      ? label
      : Object.hasOwn(paths, label)
        ? paths[label]
        : "$";
    if (!label.startsWith("$")) {
      for (const field of ["findings", "conflicts", "unknowns", "solutions"]) {
        const list =
          field === "solutions"
            ? output?.solutions
            : output?.diagnosis?.[field];
        if (!Array.isArray(list)) continue;
        const i = list.findIndex((x) => x?.id === label);
        if (i >= 0)
          path =
            (field === "solutions" ? "$" : "$.diagnosis") +
            "." +
            field +
            "[" +
            i +
            "]";
      }
      if (
        condition.includes("evidence") &&
        label !== "constraint" &&
        path.startsWith("$.diagnosis.")
      )
        path += ".evidenceRefs";
    }
    return {
      stage: label.startsWith("$") ? "schema-or-bound" : "semantic",
      path,
      condition,
      detail,
    };
  });
}
