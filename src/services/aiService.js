/**
 * AI analysis service.
 *
 * All AI access is funnelled through this module so a real structural vision
 * API can be wired in later without touching any UI component.
 * Secrets must never live in frontend code - a real integration should call a
 * server function that reads the key from an environment variable.
 */

const REMEDIES = {
  Plaster_Crack: "Remove and redo plaster.",

  Hair_Line_Plaster_Crack:
    "Open the crack in a V-groove and fill it with crack filler.",

  Masonry_Crack:
    "Fill masonry joints and redo plaster.",

  Column_Crack:
    "Carry out polymer modified mortar repairs.",

  Beam_Crack:
    "Carry out polymer modified mortar repairs.",

  Slab_Crack:
    "Carry out polymer modified mortar repairs.",

  Slab_Bulging:
    "Remove plaster and carry out polymer modified mortar repairs.",

  Column_Reinforcement_Exposed:
    "Provide additional reinforcement and carry out column jacketing with M30 grade concrete.",

  Beam_Reinforcement_Exposed:
    "Provide additional reinforcement and carry out micro-concrete jacketing.",

  Major_Slab_Reinforcement_Exposed:
    "Dismantle and recast a new slab with new reinforcement.",

  Minor_Slab_Reinforcement_Exposed:
    "Remove loose concrete cover and carry out polymer modified mortar repairs.",
};

/**
 * Analyse a structural image and return a PRELIMINARY observation.
 * The result is never a final safety decision - an engineer must verify it.
 */
export async function analyzeStructuralImage({
  file,
  component = "Component",
} = {}) {
  if (!file) {
    throw new Error("No image selected.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("https://nimastruc-final.onrender.com/predict", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("AI analysis could not be completed.");
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.error || "AI analysis failed.");
  }

  const predictedDefect = result.predicted_defect;

  const readableDefect = predictedDefect.replaceAll("_", " ");

  const remedy =
    REMEDIES[predictedDefect] ||
    "Remedial action should be determined after site verification by a qualified structural engineer.";

  return {
    status: "Preliminary — Engineer verification required.",
    component,
    observation: `Possible ${readableDefect.toLowerCase()} detected.`,
    category: predictedDefect,
    severity:
  result.confidence >= 70
    ? "High"
    : result.confidence >= 40
    ? "Moderate"
    : "Low",
    confidence: result.confidence,
    notes: remedy,
    remedy,
    predictedDefect,
    topPredictions: result.top_predictions,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Tidies up engineer-entered building details. It may only reformat or clarify
 * text the user already entered - it must never invent engineering information.
 */
export async function improveInspectionDetails(details) {
  await wait(900);
  const clean = (value) =>
    String(value ?? "")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^./, (c) => c.toUpperCase());
  return {
    ...details,
    buildingName: clean(details.buildingName),
    location: clean(details.location),
    ownerName: clean(details.ownerName),
    inspectorName: clean(details.inspectorName),
  };
}

/** Assistant replies. Never issues a final structural safety certificate. */
export async function askInspectionAssistant(question) {
  await wait(1100);
  return {
    answer:
      `Based on the inspection record, here is a preliminary note on "${question.slice(0, 80)}": ` +
      "review the flagged component against IS 456 serviceability limits, record crack width with a gauge, " +
      "and capture a close-range photograph for the report. I cannot issue a structural safety certificate — " +
      "the final assessment must be made and signed by a qualified structural engineer.",
    preliminary: true,
  };
}
