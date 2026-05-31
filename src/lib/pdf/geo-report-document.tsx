"use client";

import { Document, Page, Text, View } from "@react-pdf/renderer";
import {
  PdfFooter,
  PdfHeader,
  pdfStyles,
} from "./branded-document";

export type GeoReportPdfData = {
  companyName: string;
  version: number;
  generatedAt: string;
  visibilitySummary?: string | null;
  competitorMentions?: string | null;
  sourceDistribution?: string | null;
  recommendations?: string | null;
};

const sections: {
  key: "visibilitySummary" | "competitorMentions" | "sourceDistribution" | "recommendations";
  title: string;
}[] = [
  { key: "visibilitySummary", title: "AI 可见度摘要" },
  { key: "competitorMentions", title: "竞品 / 同类提及" },
  { key: "sourceDistribution", title: "信源分布" },
  { key: "recommendations", title: "优化建议方向" },
];

export function GeoReportDocument({
  companyName,
  version,
  generatedAt,
  ...content
}: GeoReportPdfData) {
  return (
    <Document>
      <Page size="A4" style={pdfStyles.page}>
        <PdfHeader />
        <Text style={pdfStyles.title}>{companyName} GEO 诊断报告</Text>
        <Text style={pdfStyles.subtitle}>
          版本 v{version} · 生成时间 {generatedAt}
        </Text>
        {sections.map((section) => (
          <View key={section.key}>
            <Text style={pdfStyles.sectionTitle}>{section.title}</Text>
            <Text style={pdfStyles.paragraph}>
              {(content[section.key] as string | null | undefined)?.trim() ||
                "暂无内容"}
            </Text>
          </View>
        ))}
        <PdfFooter />
      </Page>
    </Document>
  );
}
