/** MySQL "Duplicate entry" — a UNIQUE or PRIMARY KEY constraint was violated. */
export function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY';
}
