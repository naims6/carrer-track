"use client";

import { useState, type ClipboardEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Eye,
  List,
  Pencil,
  Plus,
  Sparkles,
  Text,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  htmlClipboardToMarkdown,
  parseMarkdownToBlocks,
} from "@/features/admin/lib/content-parsers";
import { AnswerBlocksRenderer } from "@/features/interview-prep/components/AnswerBlocksRenderer";
import type { AnswerBlock } from "@/features/interview-prep/data";
import { cn } from "@/lib/utils";

interface AnswerBlocksEditorProps {
  blocks: AnswerBlock[];
  onChange: (next: AnswerBlock[]) => void;
  questionTitle?: string;
}

export function AnswerBlocksEditor({
  blocks,
  onChange,
  questionTitle,
}: AnswerBlocksEditorProps) {
  const [mode, setMode] = useState<"edit" | "paste">("edit");
  const [showPreview, setShowPreview] = useState(true);
  const [pasteDraft, setPasteDraft] = useState("");

  const addBlock = (type: AnswerBlock["type"]) => {
    if (type === "paragraph") {
      onChange([...blocks, { type: "paragraph", text: "" }]);
    } else if (type === "bullets") {
      onChange([...blocks, { type: "bullets", items: [""] }]);
    } else {
      onChange([...blocks, { type: "code", code: "" }]);
    }
  };

  const updateBlock = (index: number, nextBlock: AnswerBlock) => {
    const next = [...blocks];
    next[index] = nextBlock;
    onChange(next);
  };

  const moveBlock = (index: number, direction: "up" | "down") => {
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const removeBlock = (index: number) => {
    onChange(blocks.filter((_, idx) => idx !== index));
  };

  const handleSmartPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const html = e.clipboardData.getData("text/html");
    if (html && (html.includes("<li") || html.includes("<pre") || html.includes("<h"))) {
      const converted = htmlClipboardToMarkdown(html);
      if (converted) {
        e.preventDefault();
        setPasteDraft((prev) => (prev ? `${prev}\n\n${converted}` : converted));
      }
    }
  };

  const handleApplyPaste = (replaceExisting: boolean) => {
    const parsed = parseMarkdownToBlocks(pasteDraft);
    if (parsed.length === 0) return;
    onChange(replaceExisting ? parsed : [...blocks, ...parsed]);
    setPasteDraft("");
    setMode("edit");
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
          <Button
            type="button"
            variant={mode === "edit" ? "soft" : "ghost"}
            size="sm"
            onClick={() => setMode("edit")}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Blocks ({blocks.length})</span>
          </Button>
          <Button
            type="button"
            variant={mode === "paste" ? "soft" : "ghost"}
            size="sm"
            onClick={() => setMode("paste")}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Smart Paste</span>
          </Button>
          <Button
            type="button"
            variant={showPreview ? "soft" : "ghost"}
            size="sm"
            onClick={() => setShowPreview((prev) => !prev)}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Live Preview</span>
          </Button>
        </div>

        {mode === "edit" && (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addBlock("paragraph")}
            >
              <Text className="h-3.5 w-3.5" />
              <span>Paragraph</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addBlock("bullets")}
            >
              <List className="h-3.5 w-3.5" />
              <span>Bullets</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => addBlock("code")}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Code</span>
            </Button>
          </div>
        )}
      </div>

      <div
        className={cn(
          "grid gap-4",
          showPreview ? "xl:grid-cols-2 xl:items-start" : "grid-cols-1"
        )}
      >
        <div className="min-w-0 space-y-3">
          {/* Edit Mode */}
          {mode === "edit" && (
        <div className="space-y-3">
          {blocks.length === 0 ? (
            <Card padding="compact" className="border-dashed text-center">
              <p className="py-6 text-sm text-muted-foreground">
                No answer blocks yet. Add a Paragraph, Bullet List, Code block,
                or use <strong>Smart Paste</strong> to paste directly from
                ChatGPT or Google Docs.
              </p>
            </Card>
          ) : (
            blocks.map((block, index) => (
              <Card key={index} padding="compact" className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="soft">
                    {block.type === "paragraph"
                      ? "Paragraph"
                      : block.type === "bullets"
                        ? "Bullet List"
                        : "Code Block"}
                  </Badge>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === 0}
                      onClick={() => moveBlock(index, "up")}
                      aria-label="Move block up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={index === blocks.length - 1}
                      onClick={() => moveBlock(index, "down")}
                      aria-label="Move block down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeBlock(index)}
                      aria-label="Remove block"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>

                {block.type === "paragraph" && (
                  <Textarea
                    value={block.text}
                    onChange={(e) =>
                      updateBlock(index, {
                        type: "paragraph",
                        text: e.target.value,
                      })
                    }
                    rows={3}
                    placeholder="Write explanation paragraph..."
                  />
                )}

                {block.type === "bullets" && (
                  <div className="space-y-1.5">
                    <Textarea
                      value={block.items.join("\n")}
                      onChange={(e) =>
                        updateBlock(index, {
                          type: "bullets",
                          items: e.target.value.split("\n"),
                        })
                      }
                      rows={4}
                      placeholder="One bullet point per line..."
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Each line becomes one bullet item.
                    </p>
                  </div>
                )}

                {block.type === "code" && (
                  <Textarea
                    value={block.code}
                    onChange={(e) =>
                      updateBlock(index, {
                        type: "code",
                        code: e.target.value,
                      })
                    }
                    rows={5}
                    className="font-mono text-xs"
                    placeholder="Paste or write code snippet..."
                  />
                )}
              </Card>
            ))
          )}

          {blocks.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => addBlock("paragraph")}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Paragraph</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => addBlock("bullets")}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Bullets</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => addBlock("code")}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Code</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Smart Paste Mode */}
      {mode === "paste" && (
        <Card padding="compact" className="space-y-3">
          <div>
            <p className="text-sm font-medium">
              Paste from ChatGPT or Google Docs
            </p>
            <p className="text-xs text-muted-foreground">
              Paste Markdown or formatted text directly. Headings, paragraphs,
              bullet lists, and fenced code blocks will be converted into
              structured answer blocks.
            </p>
          </div>
          <Textarea
            value={pasteDraft}
            onChange={(e) => setPasteDraft(e.target.value)}
            onPaste={handleSmartPaste}
            rows={10}
            placeholder="Paste answer content here..."
          />
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMode("edit")}
            >
              Cancel
            </Button>
            {blocks.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!pasteDraft.trim()}
                onClick={() => handleApplyPaste(false)}
              >
                Append Blocks
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={!pasteDraft.trim()}
              onClick={() => handleApplyPaste(true)}
            >
              Convert to Blocks
            </Button>
          </div>
        </Card>
      )}
        </div>

        {/* Instant Live Preview */}
        {showPreview && (
          <div className="min-w-0 xl:sticky xl:top-20">
            <Card padding="compact" className="space-y-3 bg-muted/20">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  <span>Instant Preview</span>
                </span>
                <Badge variant="outline" className="text-[10px]">
                  Live
                </Badge>
              </div>

              {questionTitle?.trim() && (
                <h3 className="font-serif text-base font-bold leading-snug text-foreground">
                  {questionTitle.trim()}
                </h3>
              )}

              {blocks.length === 0 ||
              blocks.every(
                (b) =>
                  (b.type === "paragraph" && !b.text.trim()) ||
                  (b.type === "bullets" &&
                    b.items.every((item) => !item.trim())) ||
                  (b.type === "code" && !b.code.trim())
              ) ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Start typing in the editor to see your formatted answer here
                  instantly.
                </p>
              ) : (
                <div className="rounded-md border border-border/60 bg-card p-3.5">
                  <AnswerBlocksRenderer
                    blocks={blocks
                      .map((b) => {
                        if (b.type === "bullets") {
                          return {
                            ...b,
                            items: b.items.filter((i) => i.trim().length > 0),
                          };
                        }
                        return b;
                      })
                      .filter((b) => {
                        if (b.type === "paragraph") return b.text.trim().length > 0;
                        if (b.type === "bullets") return b.items.length > 0;
                        return b.code.trim().length > 0;
                      })}
                  />
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
