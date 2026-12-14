import { describe, expect, it } from "vitest";
import { buildVietQrPayload, crc16, toTransferNote } from "./vietqr";

describe("crc16", () => {
  it("matches the CRC-16/CCITT-FALSE check value", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
});

describe("toTransferNote", () => {
  it("strips Vietnamese accents and symbols", () => {
    expect(toTransferNote("HP T12 Huyền Trang")).toBe("HP T12 Huyen Trang");
    expect(toTransferNote("Đặng Đức-Anh!")).toBe("Dang Duc Anh");
  });
  it("caps the note at 25 characters", () => {
    expect(toTransferNote("a".repeat(40))).toHaveLength(25);
  });
});

describe("buildVietQrPayload", () => {
  const payload = buildVietQrPayload({
    bin: "970436",
    account: "0123 456 789",
    amount: 3200000,
    note: "HP T12 Huyền Trang",
  });

  it("encodes bank, account, amount and note as EMV fields", () => {
    expect(payload.startsWith("000201010212")).toBe(true);
    expect(payload).toContain("0010A000000727");
    expect(payload).toContain("0006970436");
    expect(payload).toContain("01100123456789");
    expect(payload).toContain("0208QRIBFTTA");
    expect(payload).toContain("5303704");
    expect(payload).toContain("54073200000");
    expect(payload).toContain("5802VN");
    expect(payload).toContain("62220818HP T12 Huyen Trang");
  });

  it("ends with a valid checksum", () => {
    const body = payload.slice(0, -4);
    expect(body.endsWith("6304")).toBe(true);
    expect(payload.slice(-4)).toBe(crc16(body));
  });

  it("is a static QR without an amount", () => {
    const p = buildVietQrPayload({ bin: "970436", account: "1" });
    expect(p.startsWith("000201010211")).toBe(true);
    expect(p).not.toContain("5407");
  });
});
