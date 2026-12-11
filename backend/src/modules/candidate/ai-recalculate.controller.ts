import type { Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db } from "../../db";
import { candidates } from "../../db/schema";
import { requestCvAnalysis } from "../../queues/cv-analysis/queue";
import { aiSettingsService } from "../settings/ai-settings.service";
import logger from "../../utils/logger";
import { getErrorMessage } from "../../utils/error.utils";

export async function recalculateCandidateAiAnalysis(req: Request, res: Response) {
  try {
    if (!(await aiSettingsService.isCvAnalysisActive())) {
      res.status(400).json({ error: "Turn on AI CV analysis before recalculating." });
      return;
    }
    const candidateId = Number(req.params.id);
    const [candidate] = await db.select({ id: candidates.id, jobId: candidates.jobId, resumeKey: candidates.resumeKey })
      .from(candidates).where(eq(candidates.id, candidateId));
    if (!candidate) { res.status(404).json({ error: "Candidate not found." }); return; }
    if (!candidate.resumeKey) { res.status(400).json({ error: "This candidate has no CV to analyse." }); return; }
    const queued = await requestCvAnalysis({ candidateId, jobId: candidate.jobId, resumeKey: candidate.resumeKey }, { preserveWhenInactive: true });
    if (!queued) { res.status(400).json({ error: "AI CV analysis is no longer enabled." }); return; }
    logger.info(`AI CV recalculation requested for candidate ${candidateId} by user ${req.user?.id}`);
    res.status(202).json({ data: { queued: true } });
  } catch (error) {
    logger.error(`Failed to queue AI CV recalculation: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Failed to queue AI CV analysis." });
  }
}
