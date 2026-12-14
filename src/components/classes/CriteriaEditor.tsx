"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  useCriteria, useDeleteCriterion, useSaveCriterion, type CriterionInput, type CriterionItem,
} from "@/hooks/queries/use-classroom";

const inputCls =
  "h-9 rounded-lg border border-input bg-white px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The plan's example set for a language class. */
const SUGGESTED: Array<Pick<CriterionInput, "name" | "kind" | "minScore" | "maxScore">> = [
  { name: "Làm bài tập về nhà", kind: "yesno", minScore: 0, maxScore: 1 },
  { name: "Tham gia xây dựng bài", kind: "score", minScore: 1, maxScore: 5 },
  { name: "Từ vựng", kind: "score", minScore: 1, maxScore: 5 },
  { name: "Nói lưu loát", kind: "score", minScore: 1, maxScore: 5 },
  { name: "Đạt mục tiêu buổi học", kind: "yesno", minScore: 0, maxScore: 1 },
];

function scaleLabel(c: Pick<CriterionItem, "kind" | "minScore" | "maxScore">) {
  return c.kind === "yesno" ? "Đạt / Chưa đạt" : `Điểm ${c.minScore}–${c.maxScore}`;
}

function toInput(c: CriterionItem, patch: Partial<CriterionInput> = {}): CriterionInput {
  return {
    classId: c.classId, name: c.name, kind: c.kind, minScore: c.minScore,
    maxScore: c.maxScore, sortOrder: c.sortOrder, active: c.active, ...patch,
  };
}

/** Criteria for one class, or (classId null) the ones used by every class. */
export default function CriteriaEditor({ classId }: { classId: number | null }) {
  const { data: all, isLoading } = useCriteria();
  const { mutateAsync: save, isPending: saving } = useSaveCriterion();
  const { mutate: remove } = useDeleteCriterion();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"score" | "yesno">("score");
  const [max, setMax] = useState(5);

  const list = (all ?? []).filter((c) => c.classId === classId);
  const nextOrder = list.reduce((m, c) => Math.max(m, c.sortOrder), 0) + 1;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await save({
        input: {
          classId, name: name.trim(), kind, minScore: kind === "yesno" ? 0 : 1, maxScore: kind === "yesno" ? 1 : max,
          sortOrder: nextOrder, active: true,
        },
      });
      setName("");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  async function addSuggested() {
    try {
      for (const [i, s] of SUGGESTED.entries()) {
        await save({ input: { ...s, classId, sortOrder: nextOrder + i, active: true } });
      }
      toast.success("Đã thêm bộ tiêu chí gợi ý");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <div className="space-y-3">
      {isLoading ? (
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
      ) : list.length === 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          Chưa có tiêu chí.
          <Button type="button" size="sm" variant="outline" disabled={saving} onClick={addSuggested}>
            <Sparkles size={14} /> Dùng bộ gợi ý
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {list.map((c) => (
            <li key={c.id} className="flex items-center gap-2 px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className={c.active ? "text-sm font-medium" : "text-sm font-medium text-muted-foreground line-through"}>{c.name}</div>
                <div className="text-xs text-muted-foreground">{scaleLabel(c)}</div>
              </div>
              <Switch
                checked={c.active}
                aria-label="Đang dùng"
                onCheckedChange={(v) => save({ id: c.id, input: toInput(c, { active: v }) }).catch((e) => toast.error(e.message))}
              />
              <button
                type="button"
                aria-label="Xoá tiêu chí"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                onClick={() =>
                  remove(c.id, {
                    onSuccess: (r) => r.archived && toast.info("Tiêu chí đã có điểm nên chỉ được tắt, không xoá"),
                    onError: (e) => toast.error(e.message),
                  })
                }
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={add} className="flex flex-wrap items-center gap-2">
        <input className={`${inputCls} min-w-[160px] flex-1`} placeholder="Tên tiêu chí, ví dụ: Ngữ pháp" value={name} onChange={(e) => setName(e.target.value)} />
        <select className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as "score" | "yesno")} aria-label="Loại tiêu chí">
          <option value="score">Chấm điểm</option>
          <option value="yesno">Đạt / Chưa đạt</option>
        </select>
        {kind === "score" && (
          <select className={inputCls} value={max} onChange={(e) => setMax(Number(e.target.value))} aria-label="Thang điểm">
            <option value={5}>1–5</option>
            <option value={10}>1–10</option>
          </select>
        )}
        <Button type="submit" size="sm" disabled={saving || !name.trim()}><Plus size={14} /> Thêm</Button>
      </form>
    </div>
  );
}
