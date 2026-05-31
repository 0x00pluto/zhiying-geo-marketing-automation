"use client";

import { Text, View, StyleSheet } from "@react-pdf/renderer";
import { pdfFontFamily, registerPdfFonts } from "./fonts";
import { PRODUCT_NAME } from "@/lib/brand";

registerPdfFonts();

export { PRODUCT_NAME };

export const pdfStyles = StyleSheet.create({
  page: {
    paddingTop: 56,
    paddingBottom: 48,
    paddingHorizontal: 40,
    fontFamily: pdfFontFamily,
    fontSize: 11,
    lineHeight: 1.6,
    color: "#1a1a1a",
  },
  header: {
    position: "absolute",
    top: 20,
    left: 40,
    right: 40,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    paddingBottom: 8,
  },
  headerText: {
    fontSize: 9,
    color: "#6b7280",
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: {
    fontSize: 8,
    color: "#9ca3af",
  },
  title: {
    fontSize: 20,
    fontWeight: 700,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 10,
    color: "#6b7280",
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: 700,
    marginTop: 16,
    marginBottom: 6,
    color: "#111827",
  },
  paragraph: {
    marginBottom: 8,
    textAlign: "justify",
  },
  listItem: {
    marginBottom: 4,
    paddingLeft: 8,
  },
});

export function PdfHeader() {
  return (
    <View style={pdfStyles.header} fixed>
      <Text style={pdfStyles.headerText}>{PRODUCT_NAME}</Text>
    </View>
  );
}

export function PdfFooter({ pageLabel }: { pageLabel?: string }) {
  return (
    <View style={pdfStyles.footer} fixed>
      <Text style={pdfStyles.footerText}>{PRODUCT_NAME}</Text>
      <Text
        style={pdfStyles.footerText}
        render={({ pageNumber, totalPages }) =>
          pageLabel ?? `${pageNumber} / ${totalPages}`
        }
      />
    </View>
  );
}
