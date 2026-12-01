"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { usePipeline } from "@/hooks/queries/use-pipeline";
import { useJobAssessments } from "@/hooks/queries/use-assessments";
import { useJobAssignments } from "@/hooks/queries/use-assignments";
import { boardKey, useMoveCandidateStage } from "@/hooks/queries/use-candidates";
import type { Candidate, StageType } from "@/types";

export function MoveCandidateDialog({ candidate, targetType, onClose }: { candidate: Candidate; targetType?: StageType; onClose: () => void }) {
  const [stageId, setStageId] = useState("");
  const automaticMoveStarted = useRef(false);
  const pipeline = usePipeline(candidate.jobId);
  const assessments = useJobAssessments(candidate.jobId);
  const assignments = useJobAssignments(candidate.jobId);
  const move = useMoveCandidateStage();
  const queryClient = useQueryClient();
  const stages = [...(pipeline.data?.data ?? [])].sort((a, b) => a.position - b.position);
  const options = stages.filter((stage) => stage.id !== candidate.currentStageId && (!targetType || stage.stageType === targetType));
  const target = options.find((stage) => stage.id === Number(stageId)) ?? (targetType && options.length === 1 ? options[0] : undefined);
  const loading = pipeline.isPending || assessments.isPending || assignments.isPending;
  const failed = pipeline.isError || assessments.isError || assignments.isError;
  const effects = [
    target?.stageType === "offer" ? "create an offer draft" : null,
    assessments.data?.data.some((item) => item.triggerStageId === target?.id) ? "send an assessment invitation" : null,
    assignments.data?.data.some((item) => item.triggerStageId === target?.id) ? "send an assignment" : null,
  ].filter(Boolean);

  const moveTo = (destination: NonNullable<typeof target>) => {
    move.mutate({ id: candidate.id, newStageId: destination.id }, {
      onSuccess: (result) => {
        void queryClient.invalidateQueries({ queryKey: ["candidates"] });
        void queryClient.invalidateQueries({ queryKey: boardKey(candidate.jobId) });
        void queryClient.invalidateQueries({ queryKey: ["jobs", "list"] });
        void queryClient.invalidateQueries({ queryKey: ["offers"] });
        toast.success(`Moved ${candidate.firstName} ${candidate.lastName} to ${destination.name}`);
        if (result.stageAutomation?.assessmentInvite === "sent") toast.success("Assessment invite sent");
        if (result.stageAutomation?.assessmentInvite === "skipped_active_invite") toast.message("Assessment invite already active");
        if (result.stageAutomation?.assignmentInvite === "sent") toast.success("Assignment sent");
        if (result.stageAutomation?.assignmentInvite === "skipped_active_invite") toast.message("They already have this assignment");
        if (result.stageAutomation?.assignmentInvite === "failed") toast.error("The assignment could not be sent");
        onClose();
      },
      onError: (error) => {
        toast.error(error.message || "Couldn't move the candidate. Try again.");
        if (automaticMoveStarted.current) onClose();
      },
    });
  };

  // Move as soon as a drop has an unambiguous destination without effects.
  useEffect(() => {
    if (!targetType || loading || failed || !target || effects.length > 0 || automaticMoveStarted.current) return;
    automaticMoveStarted.current = true;
    moveTo(target);
  });

  const automaticMove = !!targetType && !loading && !failed && !!target && effects.length === 0;

  if (automaticMove) return null;

  return (
    <ConfirmDeleteDialog
      open
      title={`Move ${candidate.firstName} ${candidate.lastName}`}
      description={`Choose a stage for ${candidate.jobTitle ?? "this position"}.`}
      confirmLabel="Move"
      pendingLabel="Moving"
      confirmClassName="bg-theme hover:bg-theme-hover"
      confirmDisabled={!target || loading || failed}
      isPending={move.isPending}
      onClose={onClose}
      onConfirm={() => { if (target) moveTo(target); }}
    >
      {loading ? <p className="text-sm text-slate-500">Loading stages…</p> : failed ? (
        <div className="text-sm text-red-600">Could not load the stages and their automation. <button type="button" className="underline" onClick={() => { void pipeline.refetch(); void assessments.refetch(); void assignments.refetch(); }}>Try again</button></div>
      ) : (
        <div>
          <label htmlFor="move-stage" className="mb-2 block text-sm font-medium">Move to stage</label>
          <select id="move-stage" value={target ? String(target.id) : stageId} onChange={(event) => setStageId(event.target.value)} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900">
            <option value="">Select a stage</option>
            {options.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
          </select>
          {options.length === 0 && <p className="mt-2 text-sm text-slate-500">No other stages are available in this group for this position.</p>}
          {effects.length > 0 && <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">This move may {effects.join(", ")}. Invitations cannot be undone.</p>}
        </div>
      )}
    </ConfirmDeleteDialog>
  );
}
