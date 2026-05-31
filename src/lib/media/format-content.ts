export type CopyFormat = "markdown" | "html" | "plain";

export function formatContentForCopy(
  title: string,
  body: string,
  format: CopyFormat
): string {
  switch (format) {
    case "markdown":
      return `# ${title}\n\n${body}`;
    case "html":
      return `<h1>${escapeHtml(title)}</h1>\n${body
        .split(/\n{2,}/)
        .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`)
        .join("\n")}`;
    case "plain":
      return `${title}\n\n${body}`;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
