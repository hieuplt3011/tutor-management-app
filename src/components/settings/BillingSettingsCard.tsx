"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useBillingSettings, useSaveBillingSettings } from "@/hooks/queries/use-classroom";
import { Card, FieldLabel, MoneyInput } from "@/components/classroom/shared";
import { BANKS } from "@/lib/vietqr";

const inputCls =
  "h-10 w-full rounded-xl border border-input bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Fee rules and the bank account printed as a VietQR on every fee slip. */
export default function BillingSettingsCard() {
  const { data, isLoading } = useBillingSettings();
  const { mutate: save, isPending } = useSaveBillingSettings();
  const [slipTitle, setSlipTitle] = useState("");
  const [bankBin, setBankBin] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankHolder, setBankHolder] = useState("");
  const [defaultFee, setDefaultFee] = useState<number | null>(null);
  const [chargeUnexcused, setChargeUnexcused] = useState(false);
  const [billingDay, setBillingDay] = useState(1);

  useEffect(() => {
    if (!data) return;
    setSlipTitle(data.slipTitle ?? "");
    setBankBin(data.bankBin ?? "");
    setBankAccount(data.bankAccount ?? "");
    setBankHolder(data.bankHolder ?? "");
    setDefaultFee(data.defaultFee || null);
    setChargeUnexcused(data.chargeUnexcused);
    setBillingDay(data.billingDay ?? 1);
  }, [data]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!!bankBin !== !!bankAccount.trim()) return toast.error("Chọn ngân hàng và nhập số tài khoản");
    save(
      {
        slipTitle: slipTitle.trim() || null,
        bankBin: bankBin || null,
        bankAccount: bankAccount.trim() || null,
        bankHolder: bankHolder.trim() || null,
        defaultFee: defaultFee ?? 0,
        chargeUnexcused,
        billingDay,
      },
      { onSuccess: () => toast.success("Đã lưu cài đặt học phí"), onError: (err) => toast.error(err.message) }
    );
  }

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold">Học phí và chuyển khoản</h2>
      <p className="mb-4 text-xs text-muted-foreground">Dùng để tính học phí và tạo mã VietQR trên phiếu học phí.</p>
      {isLoading ? (
        <div className="h-48 animate-pulse rounded-lg bg-muted" />
      ) : (
        <form onSubmit={submit} className="grid gap-3">
          <div>
            <FieldLabel htmlFor="slip-title">Tên hiển thị trên phiếu</FieldLabel>
            <input id="slip-title" className={inputCls} value={slipTitle} onChange={(e) => setSlipTitle(e.target.value)} placeholder={data?.name ?? "Trung Hiếu"} />
          </div>
          <div>
            <FieldLabel htmlFor="bank">Ngân hàng</FieldLabel>
            <select id="bank" className={inputCls} value={bankBin} onChange={(e) => setBankBin(e.target.value)}>
              <option value="">Chọn ngân hàng</option>
              {[...BANKS].sort((a, b) => a.name.localeCompare(b.name)).map((b) => (
                <option key={b.bin} value={b.bin}>{b.name}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="bank-account">Số tài khoản</FieldLabel>
              <input id="bank-account" inputMode="numeric" className={inputCls} value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} placeholder="0123456789" />
            </div>
            <div>
              <FieldLabel htmlFor="bank-holder">Chủ tài khoản</FieldLabel>
              <input id="bank-holder" className={`${inputCls} uppercase`} value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} placeholder="NGUYEN TRUNG HIEU" />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="default-fee">Học phí mặc định mỗi buổi</FieldLabel>
            <MoneyInput id="default-fee" value={defaultFee} onChange={setDefaultFee} placeholder="Dùng khi lớp chưa đặt học phí" />
          </div>
          <div>
            <FieldLabel htmlFor="billing-day">Kỳ học phí bắt đầu từ ngày</FieldLabel>
            <select id="billing-day" className={inputCls} value={billingDay} onChange={(e) => setBillingDay(Number(e.target.value))}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d === 1 ? "Ngày 1 (theo tháng dương lịch)" : `Ngày ${d} (đến ngày ${d - 1} tháng sau)`}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
            <div>
              <div className="text-sm font-medium">Tính phí buổi vắng không phép</div>
              <div className="text-xs text-muted-foreground">Tắt: chỉ tính các buổi có mặt. Vắng có phép không bao giờ tính phí.</div>
            </div>
            <Switch checked={chargeUnexcused} onCheckedChange={setChargeUnexcused} />
          </div>
          <Button type="submit" disabled={isPending}>{isPending ? "Đang lưu..." : "Lưu cài đặt học phí"}</Button>
        </form>
      )}
    </Card>
  );
}
