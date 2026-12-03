export const pilotFields = [
  { key: "setup", label: "Puesta en marcha (CLP)", max: 1000000000 },
  { key: "operation", label: "Operación al mes (CLP)", max: 1000000000 },
  { key: "hours", label: "Horas de revisión al mes", max: 10000 },
  { key: "rate", label: "Valor de una hora (CLP)", max: 10000000 },
] as const;

export type PilotField = (typeof pilotFields)[number]["key"];
export type PilotInputs = Record<PilotField, string>;

export function initialPilotInputs(): PilotInputs {
  return { setup: "600000", operation: "80000", hours: "4", rate: "12000" };
}

export function validPilotField(field: (typeof pilotFields)[number], raw: string) {
  const value = Number(raw);
  return raw.trim() !== "" && Number.isFinite(value) && value >= 0 && value <= field.max &&
    (field.key === "hours" || Number.isInteger(value));
}

export function calculatePilotCost(input: PilotInputs, months: number) {
  if (!Number.isInteger(months) || months < 1 || months > 24 ||
      !pilotFields.every(field => validPilotField(field, input[field.key]))) return null;
  const setup = Number(input.setup);
  const operation = months * Number(input.operation);
  const review = Math.round(months * Number(input.hours) * Number(input.rate));
  const total = setup + operation + review;
  const breakEvenHours = Number(input.rate) > 0 ? Math.ceil(total / Number(input.rate)) : null;
  return { setup, operation, review, total, breakEvenHours };
}
