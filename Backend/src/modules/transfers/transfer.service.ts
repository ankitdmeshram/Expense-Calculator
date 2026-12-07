import { AppError } from '../../shared/errors/AppError.js';
import type { Paginated } from '../../shared/types/pagination.js';
import type { AccountRepository } from '../accounts/account.repository.js';
import { checkAccountChoice } from '../accounts/accountChoice.js';
import type { TransferRepository } from './transfer.repository.js';
import type { TransferDto } from './transfer.schemas.js';
import {
  toPublicTransfer,
  type ListTransfersParams,
  type PublicTransfer,
  type TransferData,
} from './transfer.types.js';

/** Transfer rules: money moved between two of the user's own accounts. Knows nothing about HTTP or Knex. */
export class TransferService {
  constructor(
    private readonly transfers: TransferRepository,
    private readonly accounts: Pick<AccountRepository, 'findById'>,
  ) {}

  async list(userId: string, params: ListTransfersParams): Promise<Paginated<PublicTransfer>> {
    const page = await this.transfers.list(userId, params);
    return { ...page, items: page.items.map(toPublicTransfer) };
  }

  async find(userId: string, id: string): Promise<PublicTransfer> {
    const transfer = await this.transfers.findById(userId, id);
    if (!transfer) throw this.notFound();
    return toPublicTransfer(transfer);
  }

  async create(userId: string, dto: TransferDto): Promise<PublicTransfer> {
    return toPublicTransfer(await this.transfers.create(userId, await this.toData(userId, dto)));
  }

  async update(userId: string, id: string, dto: TransferDto): Promise<PublicTransfer> {
    const current = await this.transfers.findById(userId, id);
    if (!current) throw this.notFound();
    const data = await this.toData(userId, dto, [current.from.id, current.to.id]);
    const updated = await this.transfers.update(userId, id, data);
    if (!updated) throw this.notFound();
    return toPublicTransfer(updated);
  }

  async delete(userId: string, id: string): Promise<void> {
    if (!(await this.transfers.delete(userId, id))) throw this.notFound();
  }

  /** Both accounts must be the user's and open (an archived one is kept only if the transfer already had it). */
  private async toData(userId: string, dto: TransferDto, kept: string[] = []): Promise<TransferData> {
    for (const field of ['fromAccountId', 'toAccountId'] as const) {
      await checkAccountChoice(this.accounts, userId, dto[field], field, kept);
    }
    return { ...dto, note: dto.note ?? null };
  }

  private notFound() {
    return AppError.notFound('Transfer not found');
  }
}
