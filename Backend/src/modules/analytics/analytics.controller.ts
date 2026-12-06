import type { Request, Response } from 'express';
import { parseOrThrow } from '../../shared/validation/parse.js';
import { summaryQuerySchema } from './analytics.schemas.js';
import type { AnalyticsService } from './analytics.service.js';

/** HTTP adapter for the signed-in user's spending summaries. */
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  summary = async (req: Request, res: Response) => {
    res.json(await this.analytics.summary(req.auth!.userId, parseOrThrow(summaryQuerySchema, req.query)));
  };
}
