import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { JobListItem } from "@/types";

const push = vi.fn();
let isManager = true;
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ prefetchQuery: vi.fn() }) }));
vi.mock("@/hooks/use-role", () => ({ useIsManager: () => isManager }));
vi.mock("@/hooks/queries/use-jobs", () => ({ useUpdateJob: () => ({ mutate: vi.fn(), isPending: false }) }));
import { JobTableRow } from "@/app/(dashboard)/jobs/_components/job-table-row";
const job = { id: 12, title: "Engineer", status: "published", employmentType: "full_time", createdAt: "2026-01-01T00:00:00Z", candidateCounts: { open: 2, total: 5 } } as JobListItem;
afterEach(() => { cleanup(); isManager = true; push.mockClear(); });
function show() { render(<table><tbody><JobTableRow job={job} departmentName="Engineering" onDelete={vi.fn()} isSelected={false} onSelectedChange={vi.fn()} /></tbody></table>); }
describe("job candidate counts", () => {
  it("links the open and total counts to the pipeline for managers", () => {
    show();
    const link = screen.getByRole("link", { name: /2 open and 5 total candidates/i });
    expect(link).toHaveAttribute("href", "/jobs/12/pipeline");
    expect(link).toHaveTextContent("2 | 5");
    expect(screen.getByRole("button", { name: "Edit Engineer" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Delete Engineer" })).toBeTruthy();
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    expect(push).not.toHaveBeenCalled();
  });
  it("shows counts without a board link to interviewers", () => {
    isManager = false; show();
    expect(screen.getByLabelText("2 open and 5 total candidates")).toHaveTextContent("2 | 5");
    expect(screen.queryByRole("link")).toBeNull();
  });
});
