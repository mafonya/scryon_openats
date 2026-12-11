import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Request, Response } from "express";

const mocks = vi.hoisted(() => ({ active: vi.fn(), rows: vi.fn(), queue: vi.fn() }));
vi.mock("../../src/db", () => ({ db: { select: () => ({ from: () => ({ where: mocks.rows }) }) } }));
vi.mock("../../src/modules/settings/ai-settings.service", () => ({ aiSettingsService: { isCvAnalysisActive: mocks.active } }));
vi.mock("../../src/queues/cv-analysis/queue", () => ({ requestCvAnalysis: mocks.queue }));
import { recalculateCandidateAiAnalysis } from "../../src/modules/candidate/ai-recalculate.controller";

beforeEach(() => { vi.resetAllMocks(); });
const request = { params: { id: "1" } } as unknown as Request;

describe("candidate AI CV recalculation", () => {
  it("does not queue when AI analysis is off", async () => {
    mocks.active.mockResolvedValue(false);
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await recalculateCandidateAiAnalysis(request, response as unknown as Response);
    expect(response.status).toHaveBeenCalledWith(400);
    expect(mocks.queue).not.toHaveBeenCalled();
  });
  it("queues only the requested candidate", async () => {
    mocks.active.mockResolvedValue(true);
    mocks.rows.mockResolvedValue([{ id: 1, jobId: 2, resumeKey: "one" }]);
    mocks.queue.mockResolvedValue(true);
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await recalculateCandidateAiAnalysis(request, response as unknown as Response);
    expect(mocks.queue).toHaveBeenCalledOnce();
    expect(mocks.queue).toHaveBeenCalledWith({ candidateId: 1, jobId: 2, resumeKey: "one" }, { preserveWhenInactive: true });
    expect(response.status).toHaveBeenCalledWith(202);
  });
  it("rejects candidates without a CV", async () => {
    mocks.active.mockResolvedValue(true);
    mocks.rows.mockResolvedValue([{ id: 1, jobId: 2, resumeKey: null }]);
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    await recalculateCandidateAiAnalysis(request, response as unknown as Response);
    expect(response.status).toHaveBeenCalledWith(400);
    expect(mocks.queue).not.toHaveBeenCalled();
  });
});
