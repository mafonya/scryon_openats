"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useDrag, useDrop } from "react-dnd";
import type { Candidate, StageType } from "@/types";

const CARD = "COLLECTIVE_HIRING_CARD";
type Column = { key: StageType | "unstaged"; label: string; dot: string };

export function BoardColumn({ column, candidates, onMove }: { column: Column; candidates: Candidate[]; onMove: (candidate: Candidate, target?: StageType) => void }) {
  const [{ isOver, canDrop }, drop] = useDrop(() => ({
    accept: CARD,
    canDrop: () => column.key !== "unstaged",
    drop: (item: { candidate: Candidate }) => {
      if (column.key !== "unstaged") onMove(item.candidate, column.key);
    },
    collect: (monitor) => ({ isOver: monitor.isOver({ shallow: true }), canDrop: monitor.canDrop() }),
  }), [column.key, onMove]);
  const attach = useCallback((node: HTMLElement | null) => { drop(node); }, [drop]);
  return (
    <section ref={attach} className={`flex w-72 flex-col rounded-lg ${isOver && canDrop ? "bg-blue-100 ring-2 ring-blue-400 dark:bg-blue-950" : "bg-slate-100 dark:bg-neutral-900"}`} aria-label={column.label}>
      <h2 className="flex items-center gap-2 px-4 py-4 text-sm font-semibold text-slate-900 dark:text-neutral-100"><span aria-hidden className={`size-2 rounded-full ${column.dot}`} />{column.label}<span className="ml-auto text-slate-500">{candidates.length}</span></h2>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
        {candidates.map((candidate) => <BoardCard key={candidate.id} candidate={candidate} onMove={onMove} />)}
        {candidates.length === 0 && <p className="px-1 py-3 text-sm text-slate-500">No candidates</p>}
      </div>
    </section>
  );
}

function BoardCard({ candidate, onMove }: { candidate: Candidate; onMove: (candidate: Candidate, target?: StageType) => void }) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: CARD,
    item: { candidate },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  }), [candidate]);
  const attach = useCallback((node: HTMLElement | null) => { drag(node); }, [drag]);
  return (
    <article ref={attach} tabIndex={0} aria-label={`${candidate.firstName} ${candidate.lastName}. Press Enter to choose a stage.`} onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onMove(candidate); } }} className={`cursor-grab rounded-md border border-slate-200 bg-white p-3 shadow-sm focus-visible:outline-2 focus-visible:outline-blue-500 active:cursor-grabbing dark:border-neutral-700 dark:bg-neutral-800 ${isDragging ? "opacity-40" : ""}`}>
      <Link href={`/candidates/${candidate.id}`} className="font-medium text-slate-900 hover:underline dark:text-neutral-100">{candidate.firstName} {candidate.lastName}</Link>
      <p className="mt-1 text-sm"><Link href={`/jobs/${candidate.jobId}/pipeline`} className="text-theme hover:underline">{candidate.jobTitle ?? "View position board"}</Link></p>
      <p className="mt-2 text-xs text-slate-500 dark:text-neutral-400">{candidate.stageName ?? "No stage"}</p>
    </article>
  );
}
