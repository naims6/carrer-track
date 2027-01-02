import type { AnswerBlock } from "@/features/interview-prep/data";

/**
 * Converts HTML pasted from Google Docs or ChatGPT into clean Markdown
 * so it can be parsed into structured AnswerBlock[] or StoryChapter[].
 */
export function htmlClipboardToMarkdown(html: string): string {
  if (typeof window === "undefined" || !html.trim()) return "";

  const doc = new DOMParser().parseFromString(html, "text/html");
  const lines: string[] = [];

  const extractInlineText = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent ?? "";
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === "br") return "\n";
    const inner = Array.from(el.childNodes).map(extractInlineText).join("");
    if (tag === "code" && el.parentElement?.tagName.toLowerCase() !== "pre") {
      return `\`${inner}\``;
    }
    return inner;
  };

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent ?? "").trim();
      if (txt) lines.push(txt);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag[1]);
      const text = extractInlineText(el).trim();
      if (text) {
        lines.push(`${"#".repeat(Math.min(level, 3))} ${text}`);
        lines.push("");
      }
      return;
    }

    if (tag === "pre") {
      const code = el.textContent ?? "";
      lines.push("```");
      lines.push(code.replace(/\n+$/, ""));
      lines.push("```");
      lines.push("");
      return;
    }

    if (tag === "ul" || tag === "ol") {
      const items = el.querySelectorAll(":scope > li");
      items.forEach((li) => {
        const text = extractInlineText(li).trim().replace(/\s+/g, " ");
        if (text) lines.push(`- ${text}`);
      });
      lines.push("");
      return;
    }

    if (tag === "p" || tag === "blockquote") {
      const text = extractInlineText(el).trim();
      if (text) {
        lines.push(text);
        lines.push("");
      }
      return;
    }

    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }
  };

  walk(doc.body);
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/**
 * Parses Markdown (from ChatGPT or converted Google Docs) into AnswerBlock[].
 */
export function parseMarkdownToBlocks(markdown: string): AnswerBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: AnswerBlock[] = [];

  let paragraphLines: string[] = [];
  let bulletItems: string[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  const flushParagraph = () => {
    const text = paragraphLines.join(" ").trim();
    if (text) {
      blocks.push({ type: "paragraph", text });
    }
    paragraphLines = [];
  };

  const flushBullets = () => {
    if (bulletItems.length > 0) {
      blocks.push({ type: "bullets", items: [...bulletItems] });
    }
    bulletItems = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith("```")) {
      if (inCode) {
        blocks.push({ type: "code", code: codeLines.join("\n").trimEnd() });
        codeLines = [];
        inCode = false;
      } else {
        flushParagraph();
        flushBullets();
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      flushBullets();
      continue;
    }

    const bulletMatch = trimmed.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      bulletItems.push(bulletMatch[1].trim());
      continue;
    }

    flushBullets();
    paragraphLines.push(trimmed);
  }

  if (inCode && codeLines.length > 0) {
    blocks.push({ type: "code", code: codeLines.join("\n").trimEnd() });
  }
  flushParagraph();
  flushBullets();

  return blocks;
}

export interface ParsedBulkQuestion {
  question: string;
  blocks: AnswerBlock[];
}

/**
 * Splits a multi-question Markdown document (headings like `## Question?`,
 * `### 1. Question?`, or `Q: Question?`) into individual questions + AnswerBlock[].
 */
export function parseBulkQuestionsMarkdown(
  markdown: string
): ParsedBulkQuestion[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const sections: { question: string; bodyLines: string[] }[] = [];

  let currentQuestion: string | null = null;
  let currentBody: string[] = [];
  let inCode = false;

  const pushCurrent = () => {
    if (currentQuestion) {
      sections.push({
        question: currentQuestion,
        bodyLines: [...currentBody],
      });
    }
    currentQuestion = null;
    currentBody = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inCode = !inCode;
      if (currentQuestion) currentBody.push(line);
      continue;
    }

    if (!inCode) {
      const headingMatch = trimmed.match(/^#{1,4}\s+(?:\d+[.)]\s*)?(.+)$/);
      const qPrefixMatch = trimmed.match(/^(?:Q\d*[:.)]|Question\s*\d*[:.)])\s*(.+)$/i);
      const boldNumMatch = trimmed.match(/^\d+[.)]\s+\*\*(.+?)\*\*$/);

      const detected =
        headingMatch?.[1] ?? qPrefixMatch?.[1] ?? boldNumMatch?.[1];

      if (detected) {
        pushCurrent();
        currentQuestion = detected.replace(/\*\*/g, "").trim();
        continue;
      }
    }

    if (currentQuestion) {
      currentBody.push(line);
    }
  }

  pushCurrent();

  return sections.map((sec) => ({
    question: sec.question,
    blocks: parseMarkdownToBlocks(sec.bodyLines.join("\n")),
  }));
}

export function parseBulkQuestionsJson(raw: string): {
  items: ParsedBulkQuestion[];
  error?: string;
} {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { items: [], error: "JSON root must be an array of questions." };
    }

    const items: ParsedBulkQuestion[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const question =
        typeof obj.question === "string" ? obj.question.trim() : "";
      if (!question) continue;

      if (Array.isArray(obj.blocks)) {
        const blocks: AnswerBlock[] = [];
        for (const b of obj.blocks) {
          if (!b || typeof b !== "object") continue;
          const block = b as Record<string, unknown>;
          if (block.type === "paragraph" && typeof block.text === "string") {
            blocks.push({ type: "paragraph", text: block.text.trim() });
          } else if (block.type === "bullets" && Array.isArray(block.items)) {
            const list = block.items
              .filter((i): i is string => typeof i === "string")
              .map((i) => i.trim())
              .filter(Boolean);
            if (list.length > 0) blocks.push({ type: "bullets", items: list });
          } else if (block.type === "code" && typeof block.code === "string") {
            blocks.push({ type: "code", code: block.code });
          }
        }
        items.push({ question, blocks });
      } else if (typeof obj.answer === "string") {
        items.push({
          question,
          blocks: parseMarkdownToBlocks(obj.answer),
        });
      } else {
        items.push({ question, blocks: [] });
      }
    }

    return { items };
  } catch (err) {
    return {
      items: [],
      error: err instanceof Error ? err.message : "Invalid JSON syntax.",
    };
  }
}
