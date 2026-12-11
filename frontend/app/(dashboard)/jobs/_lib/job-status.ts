import type { Job } from "@/types";

export type JobStatus = Job["status"];

export const STATUS_TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  draft: ["published"],
  inactive: ["published", "closed"],
  published: ["inactive", "closed"],
  closed: ["published", "archived"],
  archived: ["draft"],
};

export const STATUS_CONFIRM_COPY: Record<
  JobStatus,
  (title: string) => { heading: string; description: string }
> = {
  published: (title) => ({
    heading: "Publish this job?",
    description: `This will make "${title}" visible on your public careers page and open it up for applications.`,
  }),
  inactive: (title) => ({
    heading: "Deactivate this job?",
    description: `This will hide "${title}" from your public careers page. You can publish it again anytime. Nothing is deleted.`,
  }),
  closed: (title) => ({
    heading: "Close this job?",
    description: `This will close "${title}" and remove it from your public careers page. You can reopen it later if needed.`,
  }),
  archived: (title) => ({
    heading: "Archive this job?",
    description: `This will archive "${title}" and hide it from your active job lists. You can restore it later.`,
  }),
  draft: (title) => ({
    heading: "Restore this job to draft?",
    description: `This will move "${title}" back to draft. It won't be visible publicly until you publish it again.`,
  }),
};
