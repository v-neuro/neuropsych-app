// Morris (1993), https://knightadrc.wustl.edu/professionals-clinicians/cdr-dementia-staging-instrument/cdr-scoring-rules/
export const CDR_SCORING_VERSION = "CDR_Morris1993_v1";
export const CDR_TITLE = "CDR® – Clinical Dementia Rating";
export const CDR_COPYRIGHT = "All rights reserved. Copyright 2001 by Washington University in St. Louis, Missouri";
const ratings = [0, 0.5, 1, 2, 3];

export const CDR_DOMAINS = [
  { key: "memory", label: "Gedächtnis", values: ratings },
  { key: "orientation", label: "Orientierung", values: ratings },
  { key: "judgment", label: "Urteilsvermögen und Problemlösen", values: ratings },
  { key: "community", label: "Aktivitäten außer Haus", values: ratings },
  { key: "home", label: "Haushalt und Hobbys", values: ratings },
  { key: "personal_care", label: "Persönliche Pflege", values: [0, 1, 2, 3] },
];

// JSON numbers cannot contain a decimal comma. Preserve integers and missing values.
export function formatCdrDecimal(value) {
  return typeof value === "number" && Number.isFinite(value) && !Number.isInteger(value)
    ? String(value).replace(".", ",") : value;
}

export function localizeStoredCdr(session) {
  const cdr = session.cdr;
  if (!cdr?.ratings || (cdr.scoring_version != null && cdr.scoring_version !== CDR_SCORING_VERSION)) return session;
  const changes = CDR_DOMAINS.filter(({ key, values }) => values.includes(0.5) && cdr.ratings[key] === 0.5);
  if (!changes.length) return session;
  const ratings = { ...cdr.ratings };
  for (const { key } of changes) ratings[key] = formatCdrDecimal(0.5);
  return { ...session, cdr: { ...cdr, ratings } };
}

function globalCdr([memory, ...secondary]) {
  if (memory === 0) return secondary.filter(value => value > 0).length >= 2 ? 0.5 : 0;
  if (memory === 0.5) return secondary.filter(value => value >= 1).length >= 3 ? 1 : 0.5;

  const lower = secondary.filter(value => value < memory);
  const higher = secondary.filter(value => value > memory);
  // Three on one side and two on the other retain the memory rating.
  if (Math.min(lower.length, higher.length) === 2 && lower.length + higher.length === 5) return memory;
  const side = lower.length > higher.length ? lower : higher;
  if (side.length < 3) return memory;

  // Among the most frequent ratings on the majority side, take the closest to memory.
  const counts = new Map();
  for (const value of side) counts.set(value, (counts.get(value) || 0) + 1);
  const mostFrequent = Math.max(...counts.values());
  const tied = side.filter(value => counts.get(value) === mostFrequent);
  const score = side === lower ? Math.max(...tied) : Math.min(...tied);
  return Math.max(0.5, score);
}

export function getCdrAssessment(data) {
  const errors = {};
  const values = CDR_DOMAINS.map(({ key, label, values: allowed }) => {
    const stored = data?.ratings?.[key];
    if (stored == null) return null;
    const value = stored === "0,5" ? 0.5 : stored;
    if (allowed.includes(value)) return value;
    errors[key] = `Ungültige Bewertung für ${label}.`;
    return null;
  });
  if (data?.scoring_version != null && data.scoring_version !== CDR_SCORING_VERSION) {
    errors.version = "Die gespeicherte CDR-Bewertung verwendet eine unbekannte Auswertungsversion.";
  }
  const count = values.filter(value => value !== null).length;
  const complete = count === CDR_DOMAINS.length && !errors.version;
  return {
    values, errors, count, complete,
    global: complete ? globalCdr(values) : null,
    sum: complete ? values.reduce((a, b) => a + b, 0) : null,
  };
}

// Append the whole CDR block after the existing CSV v2 fields and their metadata.
export function getCdrExportFields(session) {
  const data = session.cdr;
  const aborted = session.cdr_aborted;
  const result = getCdrAssessment(data);
  const status = aborted ? "aborted" : result.complete ? "completed" : data ? "recorded"
    : data === null ? "not-performed" : "unknown"; // Pre-CDR sessions have no cdr property.
  const fields = {
    ...Object.fromEntries(CDR_DOMAINS.map(({ key }, index) => [`cdr_${key}`, result.values[index]])),
    cdr_global: result.global, cdr_sum_of_boxes: result.sum,
    cdr_scoring_version: data?.scoring_version ?? null,
    cdr_aborted: Number(!!aborted), cdr_abort_reason: aborted?.reason || "", cdr_abort_note: aborted?.note || "",
  };
  const invalid = Object.keys(result.errors).length > 0;
  for (const [key, value] of Object.entries(fields)) {
    if (value != null && value !== "") fields[`${key}_missing_reason`] = "";
    else if (result.errors[key.slice(4)] || (invalid && ["cdr_global", "cdr_sum_of_boxes"].includes(key))) {
      fields[`${key}_missing_reason`] = "error";
    } else fields[`${key}_missing_reason`] = status === "not-performed" ? status : "unknown";
  }
  fields.cdr_assessment_status = status;
  return fields;
}
