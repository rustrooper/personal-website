function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function highlightLine(line: string) {
  // Keep the source characters, including all delimiters and escaped punctuation.
  const tokens =
    /\[(?:\\.|[^\]\\])*\]\((?:<[^>\n]*>|[^\n)]*)\)|\\.|^#{1,6}(?= )|\*{1,3}|_{1,3}|~~|`+/g;
  let html = "";
  let offset = 0;
  for (const match of line.matchAll(tokens)) {
    const index = match.index;
    const token = match[0];
    html += escapeHtml(line.slice(offset, index));
    const style = token.startsWith("[") ? "md-link" : "md-marker";
    html += `<span class="${style}">${escapeHtml(token)}</span>`;
    offset = index + token.length;
  }
  html += escapeHtml(line.slice(offset));
  const level = /^(#{1,6}) /.exec(line)?.[1].length;
  return level
    ? `<span class="md-heading" role="heading" aria-level="${level}">${html}</span>`
    : html;
}

export function highlightMarkdown(markdown: string) {
  return markdown.split("\n").map(highlightLine).join("\n");
}
