import type ms from 'ms';

export type JwtExpiresIn = ms.StringValue | number | undefined;

export function normalizeJwtExpiration(
  value?: string | number | null,
): JwtExpiresIn {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value === 'number') {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  const numericValue = Number(trimmed);
  if (!Number.isNaN(numericValue)) {
    return numericValue;
  }

  return trimmed as ms.StringValue;
}
