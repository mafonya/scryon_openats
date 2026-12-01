import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { Candidate } from "@/types";

const mutate = vi.fn();
const automation = vi.hoisted(() => ({ assessment: true, assignment: true }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock("@/hooks/queries/use-pipeline", () => ({ usePipeline: () => ({ data: { data: [
  { id: 1, name: "Applied", position: 1, stageType: "screening" },
  { id: 2, name: "Technical", position: 2, stageType: "interview" },
] } }) }));
vi.mock("@/hooks/queries/use-assessments", () => ({ useJobAssessments: () => ({ data: { data: automation.assessment ? [{ triggerStageId: 2 }] : [] } }) }));
vi.mock("@/hooks/queries/use-assignments", () => ({ useJobAssignments: () => ({ data: { data: automation.assignment ? [{ triggerStageId: 2 }] : [] } }) }));
vi.mock("@/hooks/queries/use-candidates", () => ({ boardKey: (id: number) => ["pipeline-board", id], useMoveCandidateStage: () => ({ mutate, isPending: false }) }));

import { MoveCandidateDialog } from "@/app/(dashboard)/hiring-board/_components/move-candidate-dialog";

afterEach(() => { cleanup(); vi.clearAllMocks(); automation.assessment = true; automation.assignment = true; });

it("offers the position's other stages, warns about automation, and moves to the selected stage", () => {
  const candidate = { id: 9, jobId: 4, firstName: "Ada", lastName: "Lovelace", jobTitle: "Engineer", currentStageId: 1 } as Candidate;
  render(<MoveCandidateDialog candidate={candidate} onClose={vi.fn()} />);
  expect(screen.queryByRole("option", { name: "Applied" })).toBeNull();
  expect(screen.getByRole("button", { name: "Move" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Move to stage"), { target: { value: "2" } });
  expect(screen.getByText(/send an assessment invitation, send an assignment/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Move" }));
  expect(mutate).toHaveBeenCalledWith({ id: 9, newStageId: 2 }, expect.any(Object));
});

it("limits a dropped candidate to the selected stage group", () => {
  const candidate = { id: 9, jobId: 4, firstName: "Ada", lastName: "Lovelace", jobTitle: "Engineer", currentStageId: 1 } as Candidate;
  render(<MoveCandidateDialog candidate={candidate} targetType="interview" onClose={vi.fn()} />);
  expect(screen.getByRole("option", { name: "Technical" })).toBeTruthy();
  expect(screen.queryByRole("option", { name: "Applied" })).toBeNull();
  expect(screen.getByText(/send an assessment invitation/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Move" }));
  expect(mutate).toHaveBeenCalledWith({ id: 9, newStageId: 2 }, expect.any(Object));
});

it("moves a dropped candidate immediately when the only matching stage has no automation", () => {
  automation.assessment = false;
  automation.assignment = false;
  const candidate = { id: 9, jobId: 4, firstName: "Ada", lastName: "Lovelace", jobTitle: "Engineer", currentStageId: 1 } as Candidate;
  render(<MoveCandidateDialog candidate={candidate} targetType="interview" onClose={vi.fn()} />);
  expect(mutate).toHaveBeenCalledTimes(1);
  expect(mutate).toHaveBeenCalledWith({ id: 9, newStageId: 2 }, expect.any(Object));
  expect(screen.queryByRole("button", { name: "Move" })).toBeNull();
});
