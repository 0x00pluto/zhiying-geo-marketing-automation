import OpenAI from "openai";
import type {
  AIProvider,
  ContentOutput,
  GeoReportInput,
  GeoReportOutput,
  QuestionBatchOutput,
  StrategyDraftOutput,
} from "./types";
import { MockAIProvider } from "./mock-provider";

class OpenAIProvider implements AIProvider {
  private client: OpenAI;

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL,
    });
  }

  private async chat(prompt: string): Promise<string> {
    const res = await this.client.chat.completions.create({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });
    return res.choices[0]?.message?.content ?? "";
  }

  async generateGeoReport(input: GeoReportInput): Promise<GeoReportOutput> {
    const text = await this.chat(
      `生成 GEO 诊断报告 JSON，含 visibilitySummary, competitorMentions, sourceDistribution, recommendations。企业：${JSON.stringify(input)}`
    );
    try {
      return JSON.parse(text) as GeoReportOutput;
    } catch {
      return new MockAIProvider().generateGeoReport(input);
    }
  }

  async generateStrategyDraft(
    input: GeoReportInput
  ): Promise<StrategyDraftOutput> {
    const text = await this.chat(
      `生成策略初稿 JSON，含 persona 对象和 scenarioMatrix 数组。企业：${JSON.stringify(input)}`
    );
    try {
      return JSON.parse(text) as StrategyDraftOutput;
    } catch {
      return new MockAIProvider().generateStrategyDraft(input);
    }
  }

  async generateQuestions(
    input: GeoReportInput & { scenario: string; platform: string; count: number }
  ): Promise<QuestionBatchOutput> {
    return new MockAIProvider().generateQuestions(input);
  }

  async generateQA(input: {
    question: string;
    usp?: string;
    industry?: string;
  }): Promise<ContentOutput> {
    return new MockAIProvider().generateQA(input);
  }

  async generateNews(input: {
    topic: string;
    usp?: string;
    industry?: string;
  }): Promise<ContentOutput> {
    return new MockAIProvider().generateNews(input);
  }

  async generateMonitorSummary(input: { records: unknown[] }): Promise<string> {
    return new MockAIProvider().generateMonitorSummary(input);
  }
}

export function getAIProvider(): AIProvider {
  if (process.env.AI_PROVIDER === "openai" && process.env.OPENAI_API_KEY) {
    return new OpenAIProvider();
  }
  return new MockAIProvider();
}
