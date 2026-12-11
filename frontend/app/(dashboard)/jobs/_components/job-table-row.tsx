"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { RowDeleteButton, RowEditButton } from "@/components/table/row-actions";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { TableRow, TableCell } from "@/components/ui/table";
import { BulkSelectRowCell } from "@/components/table/bulk-selection";
import { clientFetch } from "@/lib/client-fetch";
import type {
  Job,
  JobListItem,
  PipelineStage,
  User,
  Candidate,
  CustomQuestion,
  JobAssessment,
} from "@/types";
import { EMPLOYMENT_TYPE_LABELS, STATUS_LABELS } from "@/lib/job-labels";
import { formatDate } from "@/lib/format";
import { useIsManager } from "@/hooks/use-role";
import { useUpdateJob } from "@/hooks/queries/use-jobs";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUS_CONFIRM_COPY, STATUS_TRANSITIONS, type JobStatus } from "../_lib/job-status";

const STATUS_COLORS: Record<Job["status"], string> = {
  draft: "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400",
  inactive: "bg-slate-100 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400",
  published: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400",
  closed: "bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400",
  archived: "bg-slate-100 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400",
};

interface JobTableRowProps {
  job: JobListItem;
  departmentName: string;
  onDelete: (job: Job) => void;
  isSelected: boolean;
  onSelectedChange: (checked: boolean) => void;
}

export function JobTableRow({
  job,
  departmentName,
  onDelete,
  isSelected,
  onSelectedChange,
}: JobTableRowProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isManager = useIsManager();
  const [pendingStatus, setPendingStatus] = useState<JobStatus | null>(null);
  const updateJob = useUpdateJob(job.id);
  const confirmCopy = pendingStatus ? STATUS_CONFIRM_COPY[pendingStatus](job.title) : null;

  const confirmStatusChange = () => {
    if (!pendingStatus) return;
    updateJob.mutate({ status: pendingStatus }, {
      onSuccess: () => {
        toast.success(`Job status updated to "${STATUS_LABELS[pendingStatus]}".`);
        setPendingStatus(null);
      },
      onError: () => toast.error("Failed to update the job status. Please try again."),
    });
  };

  const prefetchJob = useCallback(() => {
    const jobId = job.id;

    void queryClient.prefetchQuery({
      queryKey: ["jobs", jobId, "pipeline"],
      queryFn: () =>
        clientFetch<{ data: PipelineStage[] }>(`/jobs/${jobId}/pipeline`),
      staleTime: 1000 * 60 * 3,
    });
    void queryClient.prefetchQuery({
      queryKey: ["jobs", jobId, "team"],
      queryFn: () => clientFetch<{ data: User[] }>(`/jobs/${jobId}/team`),
      staleTime: 1000 * 60 * 5,
    });
    void queryClient.prefetchQuery({
      queryKey: ["candidates", jobId, undefined],
      queryFn: () =>
        clientFetch<{ data: Candidate[] }>(`/candidates/jobs/${jobId}`),
      staleTime: 1000 * 30,
    });
    void queryClient.prefetchQuery({
      queryKey: ["jobs", jobId, "questions"],
      queryFn: () =>
        clientFetch<{ data: CustomQuestion[] }>(`/jobs/${jobId}/questions`),
      staleTime: 1000 * 60 * 5,
    });
    void queryClient.prefetchQuery({
      queryKey: ["jobs", jobId, "assessments"],
      queryFn: () =>
        clientFetch<{ data: JobAssessment[] }>(`/jobs/${jobId}/assessments`),
      staleTime: 1000 * 60 * 5,
    });
  }, [queryClient, job.id]);

  const handleRowClick = () => router.push(`/jobs/${job.id}`);
  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/jobs/${job.id}/edit`);
  };
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(job);
  };

  return (
    <TableRow
      onClick={handleRowClick}
      onMouseEnter={prefetchJob}
      data-state={isSelected ? "selected" : undefined}
      className="border-b border-slate-300 dark:border-neutral-700 last:border-0 font-medium cursor-pointer"
    >
      <BulkSelectRowCell
        checked={isSelected}
        onCheckedChange={onSelectedChange}
      />
      <TableCell className="h-12 px-6 py-0">
        <span className="text-slate-900 dark:text-neutral-100 font-medium">
          {job.title}
        </span>
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal" onClick={(event) => event.stopPropagation()}>
        {isManager ? (
          <Select value={job.status} onValueChange={(value) => {
            if (value && value !== job.status) setPendingStatus(value as JobStatus);
          }}>
            <SelectTrigger aria-label={`Change status for ${job.title}`} disabled={updateJob.isPending} className={`h-8! border-0 text-xs font-semibold ${STATUS_COLORS[job.status]}`}>
              <SelectValue>{STATUS_LABELS[job.status]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={job.status}>{STATUS_LABELS[job.status]}</SelectItem>
              {STATUS_TRANSITIONS[job.status].map((status) => (
                <SelectItem key={status} value={status}>{STATUS_LABELS[status]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className={`inline-flex rounded-md px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLORS[job.status]}`}>
            {STATUS_LABELS[job.status]}
          </span>
        )}
        <ConfirmDeleteDialog
          open={pendingStatus !== null}
          title={confirmCopy?.heading ?? ""}
          description={confirmCopy?.description ?? ""}
          confirmLabel={pendingStatus ? `Change to ${STATUS_LABELS[pendingStatus]}` : "Confirm"}
          pendingLabel="Saving"
          confirmClassName="bg-[var(--theme-color)] hover:bg-[var(--theme-color-hover)]"
          isPending={updateJob.isPending}
          onClose={() => setPendingStatus(null)}
          onConfirm={confirmStatusChange}
        />
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {departmentName}
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {isManager ? (
          <Link href={`/jobs/${job.id}/pipeline`} onClick={(event) => event.stopPropagation()} aria-label={`${job.candidateCounts.open} open and ${job.candidateCounts.total} total candidates for ${job.title}; open hiring pipeline`} className="text-theme hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
            {job.candidateCounts.open} | {job.candidateCounts.total}
          </Link>
        ) : (
          <span aria-label={`${job.candidateCounts.open} open and ${job.candidateCounts.total} total candidates`}>{job.candidateCounts.open} | {job.candidateCounts.total}</span>
        )}
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {formatDate(job.createdAt)}
      </TableCell>
      <TableCell
        className="h-12 px-6 py-0"
        onClick={(e) => e.stopPropagation()}
      >
        {isManager && (
          <div className="flex items-center justify-end gap-2">
            <RowEditButton onClick={handleEditClick} aria-label={`Edit ${job.title}`} title="Edit job" className="w-8 px-0"><span className="sr-only">Edit</span></RowEditButton>
            <RowDeleteButton onClick={handleDeleteClick} aria-label={`Delete ${job.title}`} title="Delete job" className="w-8 px-0"><span className="sr-only">Delete</span></RowDeleteButton>
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}
