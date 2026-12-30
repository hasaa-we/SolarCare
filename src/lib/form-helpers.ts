// Empty number inputs give "" in forms; the validators expect a number or undefined.
export const toOptionalNumber = (value: unknown): number | undefined =>
  value === "" || value === null || value === undefined ? undefined : Number(value);

// Empty <select> values give ""; the validators expect undefined.
export const toOptionalString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value : undefined;
