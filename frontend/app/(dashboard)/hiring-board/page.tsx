"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RoleGuard } from "@/components/guards/role-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clientFetch } from "@/lib/client-fetch";
import type { Candidate, StageType } from "@/types";
import { MoveCandidateDialog } from "./_components/move-candidate-dialog";
import { BoardColumn } from "./_components/board-column";

const columns: { key: StageType | "unstaged"; label: string; dot: string }[] = [
  { key: "screening", label: "Screening", dot: "bg-amber-500" },
  { key: "interview", label: "Interview", dot: "bg-blue-500" },
  { key: "offer", label: "Offer", dot: "bg-green-500" },
  { key: "unstaged", label: "No stage", dot: "bg-slate-400" },
];

type CandidatePage = { data: Candidate[]; pagination: { totalPages: number } };

async function fetchCandidates() {
  const candidates: Candidate[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const result = await clientFetch<CandidatePage>(`/candidates?limit=200&page=${page}`);
    candidates.push(...result.data);
    totalPages = result.pagination.totalPages;
    page++;
  } while (page <= totalPages);
  return candidates.filter((candidate) => candidate.status !== "rejected");
}

export default function HiringBoardPage() {
  return <RoleGuard allow="manager" redirectTo="/candidates"><HiringBoard /></RoleGuard>;
}

function HiringBoard() {
  const [search, setSearch] = useState("");
  const [move, setMove] = useState<{ candidate: Candidate; target?: StageType } | null>(null);
  const requestMove = useCallback((candidate: Candidate, target?: StageType) => setMove({ candidate, target }), []);
  const board = useQuery({
    queryKey: ["candidates", "all", "hiring-board"],
    queryFn: fetchCandidates,
    staleTime: 15_000,
    refetchOnMount: "always",
  });
  const candidates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (board.data ?? []).filter((candidate) =>
      `${candidate.firstName} ${candidate.lastName} ${candidate.jobTitle ?? ""} ${candidate.stageName ?? ""}`.toLowerCase().includes(term),
    );
  }, [board.data, search]);

  return (
    <div className="flex h-[calc(100vh-var(--header-height))] min-w-0 flex-col bg-slate-50 dark:bg-neutral-950">
      <div className="border-b border-slate-200 bg-white px-6 py-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-neutral-100">Hiring Board</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">Drag candidates between stage groups, or focus a card and press Enter to choose a stage.</p>
        <Input className="mt-4 max-w-sm" placeholder="Search candidates, positions or stages" aria-label="Search candidates, positions or stages" value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      {board.isPending ? (
        <p className="p-6 text-sm text-slate-500">Loading hiring board…</p>
      ) : board.isError ? (
        <div className="p-6"><p className="mb-3 text-sm">The hiring board could not be loaded.</p><Button variant="cancel" onClick={() => board.refetch()}>Try again</Button></div>
      ) : (
        <div className="min-h-0 flex-1 overflow-auto">
          <div className="flex h-full min-w-max items-stretch gap-4 p-6">
            {columns.map((column) => {
              const people = candidates.filter((candidate) => (candidate.stageType ?? "unstaged") === column.key);
              return <BoardColumn key={column.key} column={column} candidates={people} onMove={requestMove} />;
            })}
          </div>
        </div>
      )}
      {move && <MoveCandidateDialog candidate={move.candidate} targetType={move.target} onClose={() => setMove(null)} />}
    </div>
  );
}
