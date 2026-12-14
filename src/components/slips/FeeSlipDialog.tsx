"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { CheckCircle2, Download, LineChart, Share2, Undo2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { QueryErrorState } from "@/components/ui/query-error";
import { useSaveSlip, useSlip, type SlipData } from "@/hooks/queries/use-classroom";
import { FieldLabel, monthLabel } from "@/components/classroom/shared";
import { ATTENDANCE_LABELS } from "@/lib/fees";
import { formatDateVN, formatMoneyVND } from "@/lib/time";
import { buildVietQrPayload, toTransferNote } from "@/lib/vietqr";

function shortDate(d: string) {
  return `${d.slice(8, 10)}/${d.slice(5, 7)}`;
}

function transferNote(slip: SlipData) {
  return toTransferNote(`HP T${Number(slip.month.slice(5))} ${slip.student.name}`);
}

function useQrDataUrl(slip: SlipData | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const t = slip?.teacher;
    if (!slip || !t?.bankBin || !t.bankAccount) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    const payload = buildVietQrPayload({
      bin: t.bankBin,
      account: t.bankAccount,
      amount: slip.total > 0 ? slip.total : undefined,
      note: transferNote(slip),
    });
    QRCode.toDataURL(payload, { margin: 1, width: 320, errorCorrectionLevel: "M" })
      .then((u) => !cancelled && setUrl(u))
      .catch(() => !cancelled && setUrl(null));
    return () => {
      cancelled = true;
    };
  }, [slip]);
  return url;
}

/** The printable slip. Everything inside is captured by the PNG export. */
function SlipCard({ slip, qr }: { slip: SlipData; qr: string | null }) {
  const t = slip.teacher;
  return (
    <div className="w-full overflow-hidden rounded-xl border border-border bg-white text-foreground">
      <div className="bg-primary px-5 py-4 text-white">
        <div className="text-xs font-medium uppercase tracking-wide opacity-80">{t.title || "Phiếu học phí"}</div>
        <div className="mt-0.5 text-lg font-bold">
          {slip.from.endsWith("-01")
            ? `Phiếu học phí ${monthLabel(slip.month).toLowerCase()}`
            : `Phiếu học phí ${formatDateVN(slip.from)} – ${formatDateVN(slip.to)}`}
        </div>
      </div>

      <div className="space-y-4 px-5 py-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <div className="text-xs text-muted-foreground">Học sinh</div>
            <div className="text-base font-semibold">{slip.student.name}</div>
          </div>
          {slip.className && (
            <div className="text-right">
              <div className="text-xs text-muted-foreground">Lớp</div>
              <div className="text-sm font-medium">{slip.className}</div>
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-muted/60 px-3 py-2">
            <dt className="text-xs text-muted-foreground">Học phí / buổi</dt>
            <dd className="font-semibold tabular-nums">{slip.mixedFees ? "Theo từng buổi" : formatMoneyVND(slip.feePerLesson)}</dd>
          </div>
          <div className="rounded-lg bg-muted/60 px-3 py-2">
            <dt className="text-xs text-muted-foreground">Số buổi học</dt>
            <dd className="font-semibold tabular-nums">{slip.lessons} buổi</dd>
          </div>
        </dl>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
          <div className="flex min-w-0 flex-1 flex-col justify-center rounded-lg border border-success/30 bg-success/10 px-4 py-3">
            <div className="text-xs font-medium text-success">Tổng học phí</div>
            <div className="whitespace-nowrap text-2xl font-bold tabular-nums text-success">{formatMoneyVND(slip.total)}</div>
            {slip.paidAt && <div className="mt-1 text-xs font-medium text-success">Đã thanh toán</div>}
          </div>
          {qr && (
            <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2 sm:max-w-[60%]">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL, nothing to optimise */}
              <img src={qr} alt="Mã VietQR chuyển khoản" width={112} height={112} className="h-28 w-28" />
              <div className="min-w-0 text-xs leading-relaxed">
                <div className="font-semibold">{t.bankName || "Chuyển khoản"}</div>
                <div className="tabular-nums">{t.bankAccount}</div>
                {t.bankHolder && <div className="truncate">{t.bankHolder}</div>}
                <div className="mt-1 text-muted-foreground">ND: {transferNote(slip)}</div>
              </div>
            </div>
          )}
        </div>

        {slip.dates.length > 0 && (
          <div>
            <div className="mb-1.5 text-xs font-medium text-muted-foreground">Các buổi đã học</div>
            <div className="flex flex-wrap gap-1.5">
              {slip.dates.map((d, i) => (
                <span key={`${d}-${i}`} className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium tabular-nums text-secondary-foreground">
                  {shortDate(d)}
                </span>
              ))}
            </div>
          </div>
        )}

        {slip.absences.length > 0 && (
          <div className="text-xs text-muted-foreground">
            Vắng:{" "}
            {slip.absences
              .map((a) => `${shortDate(a.date)} (${ATTENDANCE_LABELS[a.status].toLowerCase()}${a.charged ? ", tính phí" : ""})`)
              .join(", ")}
          </div>
        )}

        {slip.progress.length > 0 && (
          <div>
            <div className="mb-1 text-xs font-medium text-muted-foreground">Tiến bộ trong tháng</div>
            <ul className="space-y-0.5 text-sm">
              {slip.progress.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
        )}

        {slip.comment && (
          <div>
            <div className="mb-1 text-xs font-medium text-muted-foreground">Nhận xét của giáo viên</div>
            <p className="whitespace-pre-line text-sm">{slip.comment}</p>
          </div>
        )}
        {slip.note && (
          <div>
            <div className="mb-1 text-xs font-medium text-muted-foreground">Ghi chú</div>
            <p className="whitespace-pre-line text-sm">{slip.note}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function FeeSlipDialog({
  studentId,
  month,
  onOpenChange,
}: {
  studentId: number | null;
  month: string;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: slip, isLoading, isError, refetch } = useSlip(studentId, month);
  const { mutate: saveSlip, isPending: saving } = useSaveSlip();
  const qr = useQrDataUrl(slip);
  const cardRef = useRef<HTMLDivElement>(null);
  const [comment, setComment] = useState("");
  const [note, setNote] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setComment(slip?.comment ?? "");
    setNote(slip?.note ?? "");
  }, [slip?.comment, slip?.note, slip?.student.id, slip?.month]);

  const dirty = !!slip && (comment !== (slip.comment ?? "") || note !== (slip.note ?? ""));
  const missingBank = !!slip && (!slip.teacher.bankBin || !slip.teacher.bankAccount);

  function fileName() {
    const safe = (slip?.student.name ?? "hoc-sinh").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").replace(/[^A-Za-z0-9]+/g, "-");
    return `HocPhi_${month}_${safe}.png`;
  }

  async function renderPng(): Promise<string | null> {
    if (!cardRef.current) return null;
    return toPng(cardRef.current, { pixelRatio: 2, backgroundColor: "#ffffff", cacheBust: true });
  }

  async function download() {
    setExporting(true);
    try {
      const url = await renderPng();
      if (!url) return;
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName();
      a.click();
    } catch {
      toast.error("Không tạo được ảnh phiếu học phí");
    } finally {
      setExporting(false);
    }
  }

  async function share() {
    setExporting(true);
    try {
      const url = await renderPng();
      if (!url) return;
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], fileName(), { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Phiếu học phí" });
      } else {
        await download();
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") toast.error("Không chia sẻ được ảnh");
    } finally {
      setExporting(false);
    }
  }

  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <Dialog open={studentId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="md:max-w-xl md:max-h-[92dvh] md:overflow-y-auto">
        <DialogTitle className="sr-only">Phiếu học phí</DialogTitle>
        <DialogDescription className="sr-only">Phiếu học phí của học sinh trong tháng</DialogDescription>

        {isError ? (
          <QueryErrorState message="Không tải được phiếu học phí" onRetry={() => refetch()} />
        ) : isLoading || !slip ? (
          <div className="h-80 animate-pulse rounded-xl bg-muted" />
        ) : (
          <div className="space-y-4">
            <div ref={cardRef}>
              <SlipCard slip={slip} qr={qr} />
            </div>

            {missingBank && (
              <p className="rounded-lg bg-warning/15 px-3 py-2 text-xs text-warning-foreground">
                Chưa có tài khoản ngân hàng nên phiếu chưa có mã QR.{" "}
                <Link href="/settings" className="font-medium underline">Thêm trong Cài đặt</Link>
              </p>
            )}

            <div className="grid gap-3">
              <div>
                <FieldLabel htmlFor="slip-comment">Nhận xét của giáo viên</FieldLabel>
                <Textarea id="slip-comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Con tiến bộ rõ ở phần từ vựng..." />
              </div>
              <div>
                <FieldLabel htmlFor="slip-note">Ghi chú</FieldLabel>
                <Textarea id="slip-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ví dụ: tháng sau nghỉ Tết từ 26/1" />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={!dirty || saving}
                onClick={() =>
                  saveSlip(
                    { studentId: slip.student.id, month, comment, note },
                    { onSuccess: () => toast.success("Đã lưu nhận xét"), onError: (e) => toast.error(e.message) }
                  )
                }
              >
                Lưu nhận xét
              </Button>
              {slip.paidAt ? (
                <Button
                  variant="outline"
                  disabled={saving}
                  onClick={() => saveSlip({ studentId: slip.student.id, month, paid: false }, { onError: (e) => toast.error(e.message) })}
                >
                  <Undo2 size={16} /> Bỏ đánh dấu đã thu
                </Button>
              ) : (
                <Button
                  className="bg-success text-success-foreground hover:bg-success/90"
                  disabled={saving || slip.total === 0}
                  onClick={() =>
                    saveSlip(
                      { studentId: slip.student.id, month, paid: true },
                      { onSuccess: () => toast.success("Đã đánh dấu đã thu"), onError: (e) => toast.error(e.message) }
                    )
                  }
                >
                  <CheckCircle2 size={16} /> Đã thu tiền
                </Button>
              )}
              <Button disabled={exporting || dirty} onClick={download} title={dirty ? "Lưu nhận xét trước khi tải" : undefined}>
                <Download size={16} /> Tải ảnh PNG
              </Button>
              {canShare && (
                <Button variant="outline" disabled={exporting || dirty} onClick={share}>
                  <Share2 size={16} /> Chia sẻ
                </Button>
              )}
              <Button variant="ghost" asChild>
                <Link href={`/students/${slip.student.id}/progress`}><LineChart size={16} /> Tiến bộ</Link>
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
