"use client";

import { Document, Page, Text, View } from "@react-pdf/renderer";
import {
  PdfFooter,
  PdfHeader,
  pdfStyles,
} from "./branded-document";

export type MonitorReportPdfData = {
  clientName: string;
  platform: string;
  question: string;
  generatedAt: string;
  summary: string;
  trend: string;
  recommendations: string[];
};

export function MonitorReportDocument({
  clientName,
  platform,
  question,
  generatedAt,
  summary,
  trend,
  recommendations,
}: MonitorReportPdfData) {
  return (
    <Document>
      <Page size="A4" style={pdfStyles.page}>
        <PdfHeader />
        <Text style={pdfStyles.title}>效果监测汇总报告</Text>
        <Text style={pdfStyles.subtitle}>
          客户：{clientName} · 平台：{platform} · 生成时间 {generatedAt}
        </Text>
        <Text style={pdfStyles.sectionTitle}>监测问题</Text>
        <Text style={pdfStyles.paragraph}>{question}</Text>
        <Text style={pdfStyles.sectionTitle}>汇总摘要</Text>
        <Text style={pdfStyles.paragraph}>{summary}</Text>
        <Text style={pdfStyles.sectionTitle}>趋势判断</Text>
        <Text style={pdfStyles.paragraph}>{trend}</Text>
        <Text style={pdfStyles.sectionTitle}>优化建议</Text>
        <View>
          {recommendations.map((item, index) => (
            <Text key={index} style={pdfStyles.listItem}>
              {index + 1}. {item}
            </Text>
          ))}
        </View>
        <PdfFooter />
      </Page>
    </Document>
  );
}
