/**
 * VietQR (NAPAS 247) payload builder.
 *
 * VietQR is an EMVCo merchant-presented QR: a string of ID-length-value fields
 * closed by a CRC-16/CCITT-FALSE checksum. Building it here (instead of linking
 * to a hosted image service) keeps the slip working offline and lets it be
 * exported as a PNG without cross-origin image issues.
 */

export interface Bank {
  bin: string;
  name: string;
}

/** Common Vietnamese banks with their NAPAS BIN. */
export const BANKS: Bank[] = [
  { bin: "970436", name: "Vietcombank" },
  { bin: "970415", name: "VietinBank" },
  { bin: "970418", name: "BIDV" },
  { bin: "970405", name: "Agribank" },
  { bin: "970407", name: "Techcombank" },
  { bin: "970422", name: "MB Bank" },
  { bin: "970416", name: "ACB" },
  { bin: "970432", name: "VPBank" },
  { bin: "970423", name: "TPBank" },
  { bin: "970403", name: "Sacombank" },
  { bin: "970441", name: "VIB" },
  { bin: "970437", name: "HDBank" },
  { bin: "970443", name: "SHB" },
  { bin: "970448", name: "OCB" },
  { bin: "970426", name: "MSB" },
  { bin: "970440", name: "SeABank" },
  { bin: "970431", name: "Eximbank" },
  { bin: "970449", name: "LPBank" },
  { bin: "970428", name: "Nam A Bank" },
  { bin: "970409", name: "Bac A Bank" },
  { bin: "970425", name: "ABBANK" },
  { bin: "970454", name: "BVBank" },
  { bin: "970438", name: "BaoViet Bank" },
  { bin: "970427", name: "VietABank" },
  { bin: "970433", name: "VietBank" },
  { bin: "970412", name: "PVcomBank" },
  { bin: "970452", name: "KienlongBank" },
  { bin: "970419", name: "NCB" },
  { bin: "970430", name: "PG Bank" },
  { bin: "970400", name: "SaigonBank" },
  { bin: "970406", name: "Vikki Bank" },
  { bin: "546034", name: "CAKE by VPBank" },
  { bin: "546035", name: "Ubank by VPBank" },
  { bin: "963388", name: "Timo" },
];

export function bankName(bin: string | null | undefined): string {
  return BANKS.find((b) => b.bin === bin)?.name ?? "";
}

function tlv(id: string, value: string): string {
  return id + String(value.length).padStart(2, "0") + value;
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF), as uppercase 4-digit hex. */
export function crc16(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Bank apps only accept plain ASCII in the transfer note, so "Huyền Trang"
 * becomes "Huyen Trang". Capped at 25 characters, the shortest limit among
 * common Vietnamese banks.
 */
export function toTransferNote(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 25)
    .trim();
}

export interface VietQrInput {
  bin: string;
  account: string;
  amount?: number;
  note?: string;
}

export function buildVietQrPayload({ bin, account, amount, note }: VietQrInput): string {
  const acct = account.replace(/\s+/g, "");
  const beneficiary = tlv("00", bin) + tlv("01", acct);
  const merchant = tlv("00", "A000000727") + tlv("01", beneficiary) + tlv("02", "QRIBFTTA");
  const hasAmount = amount !== undefined && amount > 0;
  const cleanNote = note ? toTransferNote(note) : "";

  let payload =
    tlv("00", "01") +
    tlv("01", hasAmount ? "12" : "11") +
    tlv("38", merchant) +
    tlv("53", "704") +
    (hasAmount ? tlv("54", String(Math.round(amount))) : "") +
    tlv("58", "VN") +
    (cleanNote ? tlv("62", tlv("08", cleanNote)) : "");
  payload += "6304";
  return payload + crc16(payload);
}
