import { esc } from "@gate/pages.ts";

// Shows a delivered document. Covers the Markdown that the sample documents use.

const inline = (text: string) =>
  esc(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\s][^*]*)\*/g, "<em>$1</em>");

const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((cell) => inline(cell.trim()));

function block(text: string): string {
  const lines = text.split("\n");
  const heading = /^(#{1,6})\s+(.+)$/.exec(text);
  if (heading) return heading[1]!.length === 1 ? "" : `<h4>${inline(heading[2]!)}</h4>`;
  if (lines.every((line) => line.startsWith(">"))) {
    return `<blockquote>${inline(lines.map((line) => line.replace(/^>\s?/, "")).join(" "))}</blockquote>`;
  }
  if (lines.length > 2 && lines.every((line) => line.startsWith("|"))) {
    const row = (line: string, tag: string) => `<tr>${cells(line).map((cell) => `<${tag}>${cell}</${tag}>`).join("")}</tr>`;
    return `<div class="scroll-x" tabindex="0"><table><thead>${row(lines[0]!, "th")}</thead><tbody>${lines.slice(2).map((line) => row(line, "td")).join("")}</tbody></table></div>`;
  }
  for (const [marker, tag] of [[/^[-*]\s+/, "ul"], [/^\d+\.\s+/, "ol"]] as const) {
    if (lines.every((line) => marker.test(line))) {
      return `<${tag}>${lines.map((line) => `<li>${inline(line.replace(marker, ""))}</li>`).join("")}</${tag}>`;
    }
  }
  return `<p>${inline(lines.join(" "))}</p>`;
}

export function renderMarkdown(source: string): string {
  return source.split(/\n{2,}/).map((part) => block(part.trim())).join("");
}
