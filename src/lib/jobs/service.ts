import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  asyncJobs,
  geoReports,
  contents,
  contentVersions,
} from "@/db/schema";
import { getAIProvider } from "@/lib/ai";
import { confirmDeduct, refundDeduct } from "@/lib/credits/service";

export async function createJob(
  tenantId: string,
  type: string,
  input: Record<string, unknown>,
  createdBy?: string
) {
  const id = crypto.randomUUID();
  await db.insert(asyncJobs).values({
    id,
    tenantId,
    type,
    status: "pending",
    progress: 0,
    input: JSON.stringify(input),
    createdBy,
    createdAt: new Date().toISOString(),
  });
  return id;
}

export async function getJob(id: string) {
  const [job] = await db
    .select()
    .from(asyncJobs)
    .where(eq(asyncJobs.id, id))
    .limit(1);
  return job;
}

export async function updateJobProgress(
  id: string,
  progress: number,
  status?: string
) {
  await db
    .update(asyncJobs)
    .set({
      progress,
      ...(status ? { status } : {}),
    })
    .where(eq(asyncJobs.id, id));
}

export async function completeJob(
  id: string,
  output: Record<string, unknown>
) {
  await db
    .update(asyncJobs)
    .set({
      status: "completed",
      progress: 100,
      output: JSON.stringify(output),
      completedAt: new Date().toISOString(),
    })
    .where(eq(asyncJobs.id, id));
}

export async function failJob(id: string, error: string, referenceId?: string) {
  await db
    .update(asyncJobs)
    .set({
      status: "failed",
      error,
      completedAt: new Date().toISOString(),
    })
    .where(eq(asyncJobs.id, id));
  if (referenceId) {
    await refundDeduct(referenceId);
  }
}

export async function processQABatchJob(
  jobId: string,
  referenceId: string,
  payload: {
    tenantId: string;
    operatorId: string;
    strategyId: string;
    clientId: string;
    campaignId: string;
    industry: string;
    usp?: string;
    questions: Array<{ id: string; question: string }>;
  }
) {
  try {
    await updateJobProgress(jobId, 5, "processing");
    const ai = getAIProvider();
    const createdIds: string[] = [];
    const total = payload.questions.length;

    for (let i = 0; i < total; i++) {
      const q = payload.questions[i];
      const output = await ai.generateQA({
        question: q.question,
        usp: payload.usp,
        industry: payload.industry,
      });

      const id = crypto.randomUUID();
      const ts = new Date().toISOString();
      await db.insert(contents).values({
        id,
        tenantId: payload.tenantId,
        clientId: payload.clientId,
        campaignId: payload.campaignId,
        strategyId: payload.strategyId,
        questionId: q.id,
        type: "qa",
        title: output.title,
        body: output.body,
        keywords: JSON.stringify(output.keywords),
        structureCheck: JSON.stringify(output.structureCheck),
        status: "draft",
        version: 1,
        createdAt: ts,
        updatedAt: ts,
      });

      await db.insert(contentVersions).values({
        id: crypto.randomUUID(),
        contentId: id,
        version: 1,
        title: output.title,
        body: output.body,
        createdBy: payload.operatorId,
        createdAt: ts,
      });

      createdIds.push(id);
      const progress = Math.round(((i + 1) / total) * 95);
      await updateJobProgress(jobId, progress);
    }

    await confirmDeduct(referenceId);
    await completeJob(jobId, { contentIds: createdIds });
  } catch (e) {
    await failJob(
      jobId,
      e instanceof Error ? e.message : "批量生成失败",
      referenceId
    );
  }
}

export async function processGeoReportJob(
  jobId: string,
  reportId: string,
  referenceId: string,
  input: {
    companyName: string;
    industry: string;
    products?: string;
    usp?: string;
    targetRegion?: string;
  }
) {
  try {
    await updateJobProgress(jobId, 10, "processing");
    const ai = getAIProvider();
    await updateJobProgress(jobId, 40);
    const result = await ai.generateGeoReport(input);
    await updateJobProgress(jobId, 90);

    await db
      .update(geoReports)
      .set({
        status: "completed",
        visibilitySummary: result.visibilitySummary,
        competitorMentions: result.competitorMentions,
        sourceDistribution: result.sourceDistribution,
        recommendations: result.recommendations,
        completedAt: new Date().toISOString(),
      })
      .where(eq(geoReports.id, reportId));

    await confirmDeduct(referenceId);
    await completeJob(jobId, result as unknown as Record<string, unknown>);
  } catch (e) {
    await db
      .update(geoReports)
      .set({ status: "failed" })
      .where(eq(geoReports.id, reportId));
    await failJob(
      jobId,
      e instanceof Error ? e.message : "生成失败",
      referenceId
    );
  }
}
