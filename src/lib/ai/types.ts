export interface GeoReportInput {
  companyName: string;
  industry: string;
  products?: string;
  usp?: string;
  targetRegion?: string;
}

export interface GeoReportOutput {
  visibilitySummary: string;
  competitorMentions: string;
  sourceDistribution: string;
  recommendations: string;
}

export interface StrategyDraftOutput {
  persona: Record<string, string>;
  scenarioMatrix: Array<{ scenario: string; painPoint: string }>;
}

export interface QuestionBatchOutput {
  questions: Array<{
    scenario: string;
    platform: string;
    question: string;
    answerPoints: string;
  }>;
}

export interface ContentOutput {
  title: string;
  body: string;
  keywords: string[];
  structureCheck: Record<string, boolean>;
}

export interface AIProvider {
  generateGeoReport(input: GeoReportInput): Promise<GeoReportOutput>;
  generateStrategyDraft(input: GeoReportInput): Promise<StrategyDraftOutput>;
  generateQuestions(
    input: GeoReportInput & { scenario: string; platform: string; count: number }
  ): Promise<QuestionBatchOutput>;
  generateQA(
    input: { question: string; usp?: string; industry?: string }
  ): Promise<ContentOutput>;
  generateNews(
    input: { topic: string; usp?: string; industry?: string }
  ): Promise<ContentOutput>;
  generateMonitorSummary(input: { records: unknown[] }): Promise<string>;
}

export function getMedicalDisclaimer(industry?: string): string {
  if (industry?.includes("医疗") || industry?.includes("health")) {
    return "\n\n---\n*免责声明：本文内容仅供参考，不构成医疗建议。具体诊疗请以医疗机构专业意见为准。*";
  }
  return "";
}
