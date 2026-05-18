"use client";

import { useState } from "react";
import clsx from "clsx";

interface TraversalNode {
  header?: string;
  summary?: string;
  action?: "drill" | "answer";
  depth?: number;
  children?: TraversalNode[];
}

interface Props {
  resultData: Record<string, unknown> | null | undefined;
}

export default function RaptorTreeView({ resultData }: Props) {
  const [expanded, setExpanded] = useState(false);

  if (!resultData) return null;

  // Extract traversal path from result_data — backend stores it as tree_traversal or traversal_log
  const traversal: TraversalNode[] =
    (resultData.tree_traversal as TraversalNode[]) ||
    (resultData.traversal_log as TraversalNode[]) ||
    buildTraversalFromCitations(resultData);

  if (!traversal || traversal.length === 0) return null;

  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-page-bg transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-goal-selected-bg flex items-center justify-center">
            <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h10M4 14h6M4 18h4" />
            </svg>
          </div>
          <div className="text-left">
            <p className="text-sm font-bold text-text-strong">RAPTOR Tree Traversal</p>
            <p className="text-xs text-text-label">{traversal.length} nodes explored</p>
          </div>
        </div>
        <svg
          className={clsx("w-4 h-4 text-text-muted transition-transform", expanded && "rotate-180")}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {expanded && (
        <div className="px-5 pb-5 flex flex-col gap-2 max-h-80 overflow-y-auto">
          {traversal.map((node, i) => (
            <TreeNode key={i} node={node} depth={node.depth ?? 0} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

function TreeNode({ node, depth, index }: { node: TraversalNode; depth: number; index: number }) {
  const isDrill = node.action === "drill" || !node.action;
  const indent = Math.min(depth, 4) * 16;

  return (
    <div
      className={clsx(
        "flex items-start gap-2.5 rounded-lg px-3 py-2 text-xs border",
        isDrill
          ? "bg-goal-selected-bg border-primary/10 text-primary"
          : "bg-success-bg border-success/20 text-success",
      )}
      style={{ marginLeft: indent }}
    >
      <span className="shrink-0 font-black w-4 text-center opacity-40">{index + 1}</span>
      <div className="flex-1 min-w-0">
        {node.header && (
          <p className="font-bold truncate">{node.header}</p>
        )}
        {node.summary && (
          <p className="opacity-70 leading-relaxed line-clamp-2 mt-0.5">{node.summary}</p>
        )}
      </div>
      <span className={clsx(
        "shrink-0 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded",
        isDrill ? "bg-primary/10" : "bg-success/10"
      )}>
        {node.action ?? "drill"}
      </span>
    </div>
  );
}

function buildTraversalFromCitations(resultData: Record<string, unknown>): TraversalNode[] {
  // Reconstruct a visual traversal from citations if no explicit traversal log exists
  const citations = resultData.all_citations as Array<Record<string, unknown>> | undefined;
  const dataTable = resultData.data_table as Array<Record<string, unknown>> | undefined;

  const nodes: TraversalNode[] = [];

  if (resultData.narrative_summary) {
    nodes.push({ header: "Root Query", summary: "Top-level document index scanned", action: "drill", depth: 0 });
  }

  // Add one node per unique document cited
  const seenDocs = new Set<string>();
  if (citations) {
    for (const c of citations) {
      const docId = c.document_id as string;
      if (docId && !seenDocs.has(docId)) {
        seenDocs.add(docId);
        nodes.push({
          header: `Document: ${docId}`,
          summary: `Page ${c.page ?? c.page_number ?? "?"} — "${String(c.quote ?? c.exact_quote ?? "").slice(0, 80)}…"`,
          action: "drill",
          depth: 1,
        });
      }
    }
  }

  if (dataTable && dataTable.length > 0) {
    nodes.push({
      header: `Extracted ${dataTable.length} patient records`,
      summary: "Leaf nodes answered — synthesis complete",
      action: "answer",
      depth: 0,
    });
  }

  return nodes;
}
