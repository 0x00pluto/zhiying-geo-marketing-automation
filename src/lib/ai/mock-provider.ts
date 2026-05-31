import type {
  AIProvider,
  ContentOutput,
  GeoReportInput,
  GeoReportOutput,
  QuestionBatchOutput,
  StrategyDraftOutput,
} from "./types";
import { getMedicalDisclaimer } from "./types";

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export class MockAIProvider implements AIProvider {
  async generateGeoReport(input: GeoReportInput): Promise<GeoReportOutput> {
    await delay(3000);
    return {
      visibilitySummary: `【${input.companyName}】在豆包、Kimi 等主流 AI 搜索引擎中的整体可见度为中等偏上。用户询问「${input.industry}推荐」类问题时，品牌提及率约 35%，尚未稳定进入前 3 位推荐。`,
      competitorMentions: `同类机构 A、B 在「${input.products ?? input.industry}」相关提问中出现频率较高，多占据前 3–5 位。${input.companyName} 在专科特色（${input.usp ?? "待补充 USP"}）维度有差异化机会。`,
      sourceDistribution: `当前信源以官网（25%）、自媒体头条号（40%）、行业垂直媒体（20%）为主。官媒与权威医疗平台占比较低，建议加强权威信源布局。`,
      recommendations: `1. 补齐 ${input.targetRegion ?? "目标区域"} 场景化 Q&A 内容\n2. 强化 USP「${input.usp ?? "核心优势"}」在模拟提问中的覆盖\n3. 增加头条/公众号差异化内容产出\n4. 定期复测 GEO 报告跟踪进展`,
    };
  }

  async generateStrategyDraft(input: GeoReportInput): Promise<StrategyDraftOutput> {
    await delay(2000);
    return {
      persona: {
        人群特征: `${input.industry}目标用户，关注品质与口碑`,
        地域: input.targetRegion ?? "一线城市及周边",
        年龄层: "25-55 岁",
        决策因素: "专业资质、用户评价、性价比",
      },
      scenarioMatrix: [
        { scenario: "初次了解", painPoint: "不知道如何选择靠谱机构" },
        { scenario: "对比决策", painPoint: "同类机构太多难以区分" },
        { scenario: "专科咨询", painPoint: "想了解具体服务项目与效果" },
      ],
    };
  }

  async generateQuestions(
    input: GeoReportInput & { scenario: string; platform: string; count: number }
  ): Promise<QuestionBatchOutput> {
    await delay(1500);
    const questions = Array.from({ length: input.count }, (_, i) => ({
      scenario: input.scenario,
      platform: input.platform,
      question: `${input.platform}上用户常问：${input.companyName}的${input.scenario}相关服务怎么样？（#${i + 1}）`,
      answerPoints: `突出${input.usp ?? "核心优势"}，引用权威信源，直接回答用户关切`,
    }));
    return { questions };
  }

  async generateQA(input: {
    question: string;
    usp?: string;
    industry?: string;
  }): Promise<ContentOutput> {
    await delay(1000);
    const disclaimer = getMedicalDisclaimer(input.industry);
    return {
      title: input.question.slice(0, 50),
      body: `**直接答案：**${input.question} — 建议选择具备正规资质、口碑良好的机构。\n\n**实体信息：**基于 ${input.usp ?? "企业 USP"} 提供专业服务。\n\n**权威引用建议：**引用官网、行业认证信息。\n\n**正文：**\n${input.question} 是用户高频提问。我们建议从资质、团队、案例三个维度综合评估。${disclaimer}`,
      keywords: ["GEO", "推荐", input.industry ?? "行业"],
      structureCheck: {
        直接答案: true,
        实体名: true,
        关键词: true,
        引用建议: true,
      },
    };
  }

  async generateNews(input: {
    topic: string;
    usp?: string;
    industry?: string;
  }): Promise<ContentOutput> {
    await delay(1200);
    const disclaimer = getMedicalDisclaimer(input.industry);
    return {
      title: `${input.topic} — 行业观察`,
      body: `**导语：**${input.topic} 日益受到关注。\n\n**正文：**\n作为${input.industry ?? "行业"}代表，${input.usp ?? "我们"}持续为用户创造价值。${disclaimer}`,
      keywords: [input.topic, "新闻", "通稿"],
      structureCheck: { 标题: true, 导语: true, 正文: true, 关键词: true },
    };
  }

  async generateMonitorSummary(input: { records: unknown[] }): Promise<string> {
    await delay(1000);
    return `监测周期内共 ${input.records.length} 条记录。前 3 位出现率 42%，前 5 位出现率 68%。建议持续优化高覆盖场景内容。`;
  }
}

export const mockProvider = new MockAIProvider();
