import { AppError } from '../../shared/errors/AppError.js';
import type { AccountRepository } from './account.repository.js';

/**
 * Checks an account picked for money moving (an expense paid from it, income into it, a transfer, a bill's default
 * account): it must be one of the user's, and open. An archived one is allowed only if the record already had it
 * (`kept`), so old records can still be edited. Nothing picked (null/undefined) is fine.
 * Throws 422 on `field` otherwise.
 */
export async function checkAccountChoice(
  accounts: Pick<AccountRepository, 'findById'>,
  userId: string,
  accountId: string | null | undefined,
  field = 'accountId',
  kept: (string | null | undefined)[] = [],
): Promise<void> {
  if (!accountId) return;
  const account = await accounts.findById(userId, accountId);
  if (!account || (account.archivedAt && !kept.includes(account.id))) {
    throw AppError.validation({ [field]: ['Pick one of your open accounts'] });
  }
}

/**
 * The account a bill or EMI is paid from: the one picked in "Mark paid" (checked; null = not tracked), or when
 * none is given, the default one if it is still open (archived since: not tracked).
 */
export async function resolvePayFrom(
  accounts: Pick<AccountRepository, 'findById'>,
  userId: string,
  picked: string | null | undefined,
  fallback: string | null | undefined,
): Promise<string | null> {
  if (picked !== undefined) {
    await checkAccountChoice(accounts, userId, picked);
    return picked;
  }
  if (!fallback) return null;
  const account = await accounts.findById(userId, fallback);
  return account && !account.archivedAt ? account.id : null;
}
