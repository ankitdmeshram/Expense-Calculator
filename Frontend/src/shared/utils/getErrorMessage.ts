/** Turns any thrown value into a message that is safe to show the user. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof TypeError) return 'Cannot reach the server. Check your connection.';
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
