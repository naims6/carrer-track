import type { AnswerBlock } from "@/features/interview-prep/data";

interface AnswerBlocksRendererProps {
  blocks: AnswerBlock[];
}

export function AnswerBlocksRenderer({ blocks }: AnswerBlocksRendererProps) {
  return (
    <>
      {blocks.map((block, idx) => {
        if (block.type === "paragraph") {
          return (
            <p
              key={idx}
              className="mb-3.5 text-[15px] leading-[1.65] text-foreground/90 last:mb-0 sm:text-[16px] sm:leading-[1.7]"
            >
              {block.text}
            </p>
          );
        }

        if (block.type === "bullets") {
          return (
            <ul
              key={idx}
              className="my-3.5 list-disc space-y-2 pl-5 text-[15px] leading-[1.65] text-foreground/90 last:mb-0 sm:pl-6 sm:text-[16px] sm:leading-[1.7]"
            >
              {block.items.map((bullet, bIdx) => (
                <li key={bIdx}>{bullet}</li>
              ))}
            </ul>
          );
        }

        return (
          <pre
            key={idx}
            className="my-4 overflow-x-auto rounded-lg border border-border bg-code-bg p-3 font-mono text-[13px] leading-[1.55] text-code-foreground last:mb-0 sm:p-4 sm:text-[13.5px]"
          >
            <code>{block.code}</code>
          </pre>
        );
      })}
    </>
  );
}
