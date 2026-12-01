import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { db } from "../../src/db";
import { company, departments } from "../../src/db/schema/company";
import { jobs } from "../../src/db/schema/jobs";
import { candidates } from "../../src/db/schema/candidates";
import { jobHiringTeam } from "../../src/db/schema/pipeline";
import { users } from "../../src/db/schema/users";
import { jobService } from "../../src/modules/job/job.service";

const suffix = `job-count-${Date.now()}`;
let companyId: number, userId: number, jobId: number, emptyJobId: number, otherJobId: number;
beforeAll(async () => {
  const [co] = await db.insert(company).values({ name: suffix, email: `${suffix}@example.test` }).returning();
  companyId = co!.id;
  const [department] = await db.insert(departments).values({ companyId, name: suffix }).returning();
  const [user] = await db.insert(users).values({ name: "Test User", firstName: "Test", lastName: "User", email: `user-${suffix}@example.test`, role: "hiring_manager" }).returning();
  userId = user!.id;
  const created = await db.insert(jobs).values(["one", "empty", "other"].map((tag) => ({ title: `${suffix}-${tag}`, slug: `${suffix}-${tag}`, employmentType: "full_time" as const, departmentId: department!.id, createdBy: userId }))).returning();
  jobId = created[0]!.id; emptyJobId = created[1]!.id; otherJobId = created[2]!.id;
  await db.insert(jobHiringTeam).values([{ jobId, userId }, { jobId: emptyJobId, userId }]);
  await db.insert(candidates).values((["active", "offered", "rejected", "hired", "withdrawn"] as const).map((status) => ({ jobId, status, firstName: status, lastName: "Tester", email: `${status}-${suffix}@example.test` })));
});
afterAll(async () => {
  await db.delete(candidates).where(inArray(candidates.jobId, [jobId, emptyJobId, otherJobId]));
  await db.delete(jobs).where(inArray(jobs.id, [jobId, emptyJobId, otherJobId]));
  await db.delete(company).where(eq(company.id, companyId));
  await db.delete(users).where(eq(users.id, userId));
});
describe("job candidate counts", () => {
  it("counts active and offered as open and all statuses as total, including zero counts", async () => {
    const result = await jobService.getPaginated({ search: suffix, userId, limit: 15 });
    expect(result.rows.find((job) => job.id === jobId)?.candidateCounts).toEqual({ open: 2, total: 5 });
    expect(result.rows.find((job) => job.id === emptyJobId)?.candidateCounts).toEqual({ open: 0, total: 0 });
    expect(result.rows.some((job) => job.id === otherJobId)).toBe(false);
  });
});
