// Previous E-Shopy Payout Voucher code preserved (commented out for future use)
/*
import React from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Paper,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { toast } from 'react-toastify';
import { getFormattedDate } from '../../utils/common';

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const twoDigitsToWords = (num: number): string => {
  if (num < 20) return ONES[num];
  const ten = Math.floor(num / 10);
  const one = num % 10;
  return `${TENS[ten]}${one ? ` ${ONES[one]}` : ''}`.trim();
};

const threeDigitsToWords = (num: number): string => {
  const hundred = Math.floor(num / 100);
  const rest = num % 100;
  if (!hundred) return twoDigitsToWords(rest);
  if (!rest) return `${ONES[hundred]} Hundred`;
  return `${ONES[hundred]} Hundred ${twoDigitsToWords(rest)}`;
};

export const amountToIndianWords = (amount: number): string => {
  const rounded = Math.round(Number(amount) || 0);
  if (rounded <= 0) return 'Zero Rupees Only';

  const crore = Math.floor(rounded / 10000000);
  const lakh = Math.floor((rounded % 10000000) / 100000);
  const thousand = Math.floor((rounded % 100000) / 1000);
  const remainder = rounded % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${threeDigitsToWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (remainder) parts.push(threeDigitsToWords(remainder));

  return `Rupees ${parts.join(' ')} Only`;
};

export const getWalletLabelForTx = (tx: any): string => {
  const type = String(tx?.transaction_type || '').toLowerCase();
  const desc = String(tx?.description || '').toLowerCase();
  if (type.includes('product level') || desc.includes('product level')) return 'Product Level Wallet';
  if (type.includes('vendor') || desc.includes('vendor')) return 'Sale Value Wallet';
  if (type.includes('earning') || desc.includes('earning') || Number(tx?.ew_debit) > 0) return 'Earning Wallet';
  return 'First / Deposit Wallet';
};

export const getPayoutAmounts = (tx: any) => {
  const gross =
    parseFloat(tx?.vw_debit) ||
    parseFloat(tx?.ew_debit) ||
    parseFloat(tx?.gross_amount) ||
    parseFloat(tx?.net_amount) ||
    0;
  const deduction = parseFloat(tx?.deduction) || 0;
  const net = parseFloat(tx?.net_amount) > 0 ? parseFloat(tx?.net_amount) : Math.max(0, gross - deduction);
  return { gross, deduction, net };
};

export const extractVoucherDetails = (tx: any) => {
  const member = tx?.memberDetails || {};
  const vendorName = member.Name || member.name || 'Vendor';
  const memberCode = member.member_code || '-';
  const memberId = tx?.member_id || member.Member_id || member.member_id || '-';
  const mobile = member.mobileno || member.contactno || '-';
  const email = member.email || '-';
  const pan = member.Pan_no || member.pan_no || '-';
  const aadhaar = member.aadharcard_no || '-';
  const address = [member.address, member.city, member.state, member.pincode].filter(Boolean).join(', ') || '-';
  const accountHolder = member.accountName || vendorName;
  const bankName = member.bank_name || '-';
  const accountNumber = member.account_number || '-';
  const ifscCode = member.ifsc_code || '-';
  const upiId = member.upi_id || '-';

  const { gross, deduction, net } = getPayoutAmounts(tx);
  const walletLabel = getWalletLabelForTx(tx);
  const payoutDate =
    getFormattedDate(tx?.approved_at || tx?.transaction_date || tx?.updatedAt || tx?.createdAt) || '-';
  const voucherNo = `VCH-${tx?.transaction_id || tx?._id || ''}`;
  const remarks = tx?.remarks ? String(tx.remarks).trim() : '';

  return {
    vendorName,
    memberCode,
    memberId,
    mobile,
    email,
    pan,
    aadhaar,
    address,
    accountHolder,
    bankName,
    accountNumber,
    ifscCode,
    upiId,
    gross,
    deduction,
    net,
    walletLabel,
    payoutDate,
    voucherNo,
    remarks,
  };
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const wrapLines = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] => {
  const words = String(text || '-').split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : ['-'];
};

/**
 * Generates a high-resolution PNG payout voucher on an offscreen canvas and triggers
 * a direct file download â€” reliable across Android Chrome, iOS Safari, and Desktop browsers.
 * /
export const downloadVoucherAsPng = async (tx: any): Promise<void> => {
  if (!tx) return;
  const d = extractVoucherDetails(tx);
  const W = 1080;
  const H = 1480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    toast.error('Unable to generate voucher download.');
    return;
  }

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Outer navy border
  ctx.strokeStyle = '#0A2558';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, W - 40, H - 40);

  // Header gradient
  const grad = ctx.createLinearGradient(20, 20, W - 20, 200);
  grad.addColorStop(0, '#0A2558');
  grad.addColorStop(1, '#123678');
  ctx.fillStyle = grad;
  ctx.fillRect(20, 20, W - 40, 175);

  // Orange divider strip under header
  ctx.fillStyle = '#FE8001';
  ctx.fillRect(20, 195, W - 40, 8);

  // Header Left: Company Brand
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 38px Arial, sans-serif';
  ctx.fillText('E SHOPY', 54, 82);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 18px Arial, sans-serif';
  ctx.fillText('Shop No. G6, Asha Chandra Trade Centre, Opp. Court Road, Udupi - 576101', 54, 118);
  ctx.fillText('Tel: +91 9004478100   |   Email: support@eshopy.com', 54, 146);

  // Header Right: Badge + Voucher No
  drawRoundedRect(ctx, W - 290, 52, 236, 44, 22);
  ctx.fillStyle = '#FE8001';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 19px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAYOUT VOUCHER', W - 172, 80);

  ctx.textAlign = 'right';
  ctx.font = '700 20px monospace';
  ctx.fillStyle = '#FED7AA';
  ctx.fillText(d.voucherNo, W - 54, 134);
  ctx.textAlign = 'left';

  // Meta Strip
  drawRoundedRect(ctx, 50, 228, W - 100, 100, 14);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  const metaCols = [
    { label: 'TRANSACTION ID', val: tx.transaction_id || '-', color: '#0A2558' },
    { label: 'PAYOUT DATE', val: d.payoutDate, color: '#0F172A' },
    { label: 'WALLET SOURCE', val: d.walletLabel, color: '#EA580C' },
    { label: 'STATUS', val: tx.status || 'Completed', color: '#15803D' },
  ];
  const colW = (W - 140) / 4;
  metaCols.forEach((col, i) => {
    const cx = 72 + i * colW;
    ctx.fillStyle = '#64748B';
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText(col.label, cx, 264);
    ctx.fillStyle = col.color;
    ctx.font = '800 20px Arial, sans-serif';
    const wrapped = wrapLines(ctx, String(col.val), colW - 16);
    ctx.fillText(wrapped[0], cx, 298);
  });

  // Two side-by-side Detail Cards
  const cardY = 354;
  const cardH = 380;
  const cardW = (W - 124) / 2;

  const drawKVCard = (
    x: number,
    title: string,
    rows: Array<{ label: string; value: string }>
  ) => {
    drawRoundedRect(ctx, x, cardY, cardW, cardH, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#0A2558';
    ctx.font = '800 20px Arial, sans-serif';
    ctx.fillText(title, x + 22, cardY + 38);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 22, cardY + 54);
    ctx.lineTo(x + cardW - 22, cardY + 54);
    ctx.stroke();

    let ry = cardY + 86;
    rows.forEach((row) => {
      ctx.fillStyle = '#64748B';
      ctx.font = '600 17px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(row.label, x + 22, ry);

      ctx.fillStyle = '#0F172A';
      ctx.font = '700 17px Arial, sans-serif';
      ctx.textAlign = 'right';
      const lines = wrapLines(ctx, row.value, cardW - 190);
      lines.slice(0, 2).forEach((ln, idx) => {
        ctx.fillText(ln, x + cardW - 22, ry + idx * 22);
      });
      ctx.textAlign = 'left';
      ry += lines.length > 1 ? 52 : 40;
    });
  };

  drawKVCard(50, 'VENDOR / USER DETAILS', [
    { label: 'Name', value: d.vendorName },
    { label: 'Vendor Code', value: d.memberCode },
    { label: 'Member ID', value: d.memberId },
    { label: 'Mobile', value: d.mobile },
    { label: 'Email', value: d.email },
    { label: 'PAN / Aadhaar', value: `${d.pan} / ${d.aadhaar}` },
    { label: 'Address', value: d.address },
  ]);

  drawKVCard(50 + cardW + 24, 'BANK & PAYMENT ACCOUNT', [
    { label: 'Account Holder', value: d.accountHolder },
    { label: 'Bank Name', value: d.bankName },
    { label: 'Account No.', value: d.accountNumber },
    { label: 'IFSC Code', value: d.ifscCode },
    { label: 'UPI ID', value: d.upiId },
    ...(tx.reference_no ? [{ label: 'Batch / Ref No.', value: String(tx.reference_no) }] : []),
  ]);

  // Payout Summary Table
  const tblY = 764;
  drawRoundedRect(ctx, 50, tblY, W - 100, 240, 14);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Table header
  ctx.fillStyle = '#0A2558';
  ctx.fillRect(50, tblY, W - 100, 50);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 19px Arial, sans-serif';
  ctx.fillText('PARTICULARS', 74, tblY + 32);
  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT (INR)', W - 74, tblY + 32);
  ctx.textAlign = 'left';

  // Row 1
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 19px Arial, sans-serif';
  ctx.fillText(`Withdrawal / Payout Request (${d.walletLabel})`, 74, tblY + 94);
  ctx.textAlign = 'right';
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillText(
    `â‚¹${d.gross.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    W - 74,
    tblY + 94
  );
  ctx.textAlign = 'left';

  // Row 2
  ctx.fillStyle = '#475569';
  ctx.font = '600 19px Arial, sans-serif';
  ctx.fillText('Deduction / TDS', 74, tblY + 142);
  ctx.textAlign = 'right';
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillText(
    `â‚¹${d.deduction.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    W - 74,
    tblY + 142
  );
  ctx.textAlign = 'left';

  // Net Row
  ctx.fillStyle = '#ECFDF5';
  ctx.fillRect(52, tblY + 168, W - 104, 70);
  ctx.fillStyle = '#065F46';
  ctx.font = '900 23px Arial, sans-serif';
  ctx.fillText('Net Amount Paid', 74, tblY + 211);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#15803D';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.fillText(
    `â‚¹${d.net.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    W - 74,
    tblY + 212
  );
  ctx.textAlign = 'left';

  // Amount in words
  drawRoundedRect(ctx, 50, 1028, W - 100, 62, 10);
  ctx.fillStyle = '#FFF7ED';
  ctx.fill();
  ctx.strokeStyle = '#FED7AA';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#9A3412';
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillText(`Amount in Words: ${amountToIndianWords(d.net)}`, 72, 1066);

  // Admin Remarks Box
  drawRoundedRect(ctx, 50, 1112, W - 100, 148, 12);
  ctx.fillStyle = '#FFFBEB';
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FE8001';
  ctx.fillRect(50, 1112, 8, 148);

  ctx.fillStyle = '#B45309';
  ctx.font = '800 17px Arial, sans-serif';
  ctx.fillText('ADMIN REMARKS', 76, 1146);

  ctx.fillStyle = d.remarks ? '#0F172A' : '#64748B';
  ctx.font = d.remarks ? '700 20px Arial, sans-serif' : 'italic 19px Arial, sans-serif';
  const remarkLines = wrapLines(ctx, d.remarks || 'No remarks added during payout approval.', W - 170);
  remarkLines.slice(0, 3).forEach((ln, idx) => {
    ctx.fillText(ln, 76, 1184 + idx * 28);
  });

  // Signatures footer
  ctx.strokeStyle = '#94A3B8';
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, 1365);
  ctx.lineTo(420, 1365);
  ctx.moveTo(W - 420, 1365);
  ctx.lineTo(W - 80, 1365);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#475569';
  ctx.font = '700 18px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Prepared & Authorised By (E Shopy)', 250, 1396);
  ctx.fillText('Receiver / Vendor Acknowledgement', W - 250, 1396);
  ctx.textAlign = 'left';

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not download voucher image.');
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `E-Shopy-Voucher-${tx.transaction_id || Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success('Voucher downloaded successfully');
      resolve();
    }, 'image/png');
  });
};

const escapeHtml = (val: unknown): string => {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

export const openPrintableVoucherTab = (tx: any) => {
  if (!tx) return;
  const d = extractVoucherDetails(tx);
  const logoUrl = `${window.location.origin}/e-shopy.svg`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payout Voucher â€” ${escapeHtml(d.voucherNo)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px 12px 32px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      background: #f1f5f9;
      color: #0f172a;
    }
    .toolbar {
      max-width: 820px;
      margin: 0 auto 14px;
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .btn-print {
      border: none;
      background: #FE8001;
      color: #ffffff;
      font-weight: 700;
      font-size: 13px;
      padding: 10px 18px;
      border-radius: 8px;
      cursor: pointer;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 2px solid #0A2558;
      border-radius: 12px;
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #0A2558 0%, #123678 100%);
      color: #ffffff;
      padding: 18px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      border-bottom: 4px solid #FE8001;
    }
    .brand { display: flex; align-items: center; gap: 14px; }
    .logo-wrap { background: #ffffff; border-radius: 10px; padding: 6px 10px; display: flex; align-items: center; }
    .logo-wrap img { height: 34px; width: auto; }
    .company-name { font-size: 20px; font-weight: 900; }
    .company-sub { font-size: 11px; color: #cbd5e1; margin-top: 2px; line-height: 1.4; }
    .badge-col { text-align: right; }
    .voucher-title {
      display: inline-block;
      background: #FE8001;
      color: #ffffff;
      font-weight: 800;
      font-size: 12px;
      padding: 5px 12px;
      border-radius: 999px;
    }
    .voucher-no { font-size: 12px; font-family: monospace; color: #fed7aa; margin-top: 6px; font-weight: 700; }
    .body { padding: 20px 24px; }
    .meta-strip {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 18px;
    }
    .meta-label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .meta-val { font-size: 12.5px; font-weight: 800; color: #0A2558; margin-top: 2px; word-break: break-word; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 18px; }
    .card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; }
    .card-title {
      font-size: 12px;
      font-weight: 800;
      color: #0A2558;
      text-transform: uppercase;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 6px;
      margin-bottom: 10px;
    }
    .row { display: flex; justify-content: space-between; gap: 10px; padding: 4px 0; font-size: 12px; }
    .k { color: #64748b; font-weight: 600; white-space: nowrap; }
    .v { color: #0f172a; font-weight: 700; text-align: right; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th { background: #0A2558; color: #ffffff; text-align: left; font-size: 11.5px; padding: 9px 12px; }
    td { border: 1px solid #e2e8f0; padding: 9px 12px; font-size: 12.5px; }
    .num { text-align: right; font-weight: 700; }
    .net-row td { background: #ecfdf5; font-weight: 900; color: #15803d; font-size: 14px; }
    .words-box {
      background: #fff7ed;
      border: 1px solid #fed7aa;
      border-radius: 8px;
      padding: 10px 14px;
      font-size: 12.5px;
      margin-bottom: 14px;
    }
    .remarks-box {
      background: #fffbeb;
      border-left: 4px solid #FE8001;
      border-top: 1px solid #fde68a;
      border-right: 1px solid #fde68a;
      border-bottom: 1px solid #fde68a;
      border-radius: 0 8px 8px 0;
      padding: 11px 14px;
      margin-bottom: 24px;
    }
    .remarks-label { font-size: 11px; text-transform: uppercase; font-weight: 800; color: #c2410c; margin-bottom: 4px; }
    .remarks-text { font-size: 13px; color: #0f172a; font-weight: 600; white-space: pre-wrap; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 30px; padding-top: 12px; }
    .sig-box { border-top: 1px dashed #94a3b8; padding-top: 6px; text-align: center; font-size: 11.5px; color: #475569; font-weight: 700; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none; }
    }
    @media (max-width: 640px) {
      .header { flex-direction: column; align-items: flex-start; padding: 16px; }
      .badge-col { text-align: left; }
      .body { padding: 14px; }
      .meta-strip { grid-template-columns: 1fr 1fr; }
      .two-col { grid-template-columns: 1fr; }
      .sigs { grid-template-columns: 1fr; gap: 28px; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn-print" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        <div class="logo-wrap"><img src="${escapeHtml(logoUrl)}" alt="E-Shopy" /></div>
        <div>
          <div class="company-name">E SHOPY</div>
          <div class="company-sub">
            Shop No. G6, Asha Chandra Trade Centre, Opp. Court Road, Udupi, Karnataka - 576101<br />
            Tel: +91 9004478100 &nbsp;|&nbsp; Email: support@eshopy.com
          </div>
        </div>
      </div>
      <div class="badge-col">
        <div class="voucher-title">PAYOUT VOUCHER</div>
        <div class="voucher-no">${escapeHtml(d.voucherNo)}</div>
      </div>
    </div>

    <div class="body">
      <div class="meta-strip">
        <div>
          <div class="meta-label">Transaction ID</div>
          <div class="meta-val">${escapeHtml(tx.transaction_id || '-')}</div>
        </div>
        <div>
          <div class="meta-label">Payout Date</div>
          <div class="meta-val">${escapeHtml(d.payoutDate)}</div>
        </div>
        <div>
          <div class="meta-label">Wallet Source</div>
          <div class="meta-val">${escapeHtml(d.walletLabel)}</div>
        </div>
        <div>
          <div class="meta-label">Status</div>
          <div class="meta-val" style="color:#15803d;">${escapeHtml(tx.status || 'Completed')}</div>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-title">Vendor / User Details</div>
          <div class="row"><span class="k">Name</span><span class="v">${escapeHtml(d.vendorName)}</span></div>
          <div class="row"><span class="k">Vendor Code</span><span class="v">${escapeHtml(d.memberCode)}</span></div>
          <div class="row"><span class="k">Member ID</span><span class="v">${escapeHtml(d.memberId)}</span></div>
          <div class="row"><span class="k">Mobile</span><span class="v">${escapeHtml(d.mobile)}</span></div>
          <div class="row"><span class="k">Email</span><span class="v">${escapeHtml(d.email)}</span></div>
          <div class="row"><span class="k">PAN / Aadhaar</span><span class="v">${escapeHtml(d.pan)} / ${escapeHtml(d.aadhaar)}</span></div>
          <div class="row"><span class="k">Address</span><span class="v">${escapeHtml(d.address)}</span></div>
        </div>

        <div class="card">
          <div class="card-title">Bank &amp; Payment Account</div>
          <div class="row"><span class="k">Account Holder</span><span class="v">${escapeHtml(d.accountHolder)}</span></div>
          <div class="row"><span class="k">Bank Name</span><span class="v">${escapeHtml(d.bankName)}</span></div>
          <div class="row"><span class="k">Account No.</span><span class="v" style="font-family:monospace;">${escapeHtml(d.accountNumber)}</span></div>
          <div class="row"><span class="k">IFSC Code</span><span class="v" style="font-family:monospace;">${escapeHtml(d.ifscCode)}</span></div>
          <div class="row"><span class="k">UPI ID</span><span class="v">${escapeHtml(d.upiId)}</span></div>
          ${tx.reference_no ? `<div class="row"><span class="k">Batch / Ref No.</span><span class="v" style="font-family:monospace;">${escapeHtml(tx.reference_no)}</span></div>` : ''}
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Particulars</th>
            <th class="num">Amount (INR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Withdrawal / Payout Request (${escapeHtml(d.walletLabel)})</td>
            <td class="num">â‚¹${d.gross.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          </tr>
          <tr>
            <td>Deduction / TDS</td>
            <td class="num">â‚¹${d.deduction.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          </tr>
          <tr class="net-row">
            <td>Net Amount Paid</td>
            <td class="num">â‚¹${d.net.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          </tr>
        </tbody>
      </table>

      <div class="words-box">
        <strong>Amount in Words:</strong> ${escapeHtml(amountToIndianWords(d.net))}
      </div>

      <div class="remarks-box">
        <div class="remarks-label">Admin Remarks</div>
        <div class="remarks-text">${escapeHtml(d.remarks || 'No remarks added during payout approval.')}</div>
      </div>

      <div class="sigs">
        <div class="sig-box">Prepared &amp; Authorised By (E Shopy)</div>
        <div class="sig-box">Receiver / Vendor Acknowledgement</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const blobUrl = URL.createObjectURL(blob);
  window.open(blobUrl, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
};

interface PayoutVoucherDialogProps {
  open: boolean;
  onClose: () => void;
  transaction: any;
}

const InfoRow = ({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, py: 0.45 }}>
    <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, whiteSpace: 'nowrap' }}>
      {label}
    </Typography>
    <Typography
      variant="caption"
      sx={{
        color: '#0F172A',
        fontWeight: 700,
        textAlign: 'right',
        wordBreak: 'break-word',
        fontFamily: mono ? 'monospace' : 'inherit',
      }}
    >
      {value || '-'}
    </Typography>
  </Box>
);

const PayoutVoucherDialog: React.FC<PayoutVoucherDialogProps> = ({ open, onClose, transaction }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  if (!transaction) return null;

  const d = extractVoucherDetails(transaction);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      fullScreen={isMobile}
      maxWidth="md"
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : '16px',
          overflow: 'hidden',
          border: isMobile ? 'none' : '2px solid #0A2558',
          m: isMobile ? 0 : 2,
        },
      }}
    >
      <DialogTitle
        sx={{
          background: 'linear-gradient(135deg, #0A2558 0%, #123678 100%)',
          color: '#FFFFFF',
          borderBottom: '4px solid #FE8001',
          p: { xs: 1.5, sm: 2.5 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
          <Box
            sx={{
              bgcolor: '#FFFFFF',
              borderRadius: '10px',
              px: { xs: 1, sm: 1.2 },
              py: 0.55,
              display: 'flex',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            <ReceiptLongIcon sx={{ color: '#FE8001', fontSize: 20, mr: 0.4 }} />
            <Typography sx={{ fontWeight: 900, color: '#0A2558', fontSize: { xs: '0.8rem', sm: '0.9rem' } }}>
              E SHOPY
            </Typography>
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 800, fontSize: { xs: '0.95rem', sm: '1.1rem' }, lineHeight: 1.2 }}>
              Payout Voucher
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: '#FED7AA',
                fontFamily: 'monospace',
                fontWeight: 700,
                display: 'block',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {d.voucherNo}
            </Typography>
          </Box>
        </Box>

        <IconButton onClick={onClose} size="small" sx={{ color: '#FFFFFF' }} aria-label="Close voucher">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 1.5, sm: 3 }, bgcolor: '#F8FAFC' }}>
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 1.5, sm: 2 },
            mb: 1.75,
            borderRadius: '12px',
            bgcolor: '#FFFFFF',
            borderColor: '#E2E8F0',
          }}
        >
          <Grid container spacing={1.25}>
            <Grid item xs={6} sm={3}>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700, display: 'block', fontSize: '0.68rem' }}>
                TRANSACTION ID
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontWeight: 800, color: '#0A2558', fontFamily: 'monospace', fontSize: { xs: '0.78rem', sm: '0.85rem' }, wordBreak: 'break-all' }}
              >
                {transaction.transaction_id || '-'}
              </Typography>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700, display: 'block', fontSize: '0.68rem' }}>
                PAYOUT DATE
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 800, color: '#0F172A', fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
                {d.payoutDate}
              </Typography>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700, display: 'block', fontSize: '0.68rem' }}>
                WALLET SOURCE
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 800, color: '#FE8001', fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
                {d.walletLabel}
              </Typography>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700, display: 'block', fontSize: '0.68rem' }}>
                STATUS
              </Typography>
              <Chip
                icon={<CheckCircleIcon style={{ fontSize: 14, color: '#15803D' }} />}
                label={transaction.status || 'Completed'}
                size="small"
                sx={{
                  mt: 0.25,
                  bgcolor: '#DCFCE7',
                  color: '#15803D',
                  fontWeight: 800,
                  fontSize: '0.72rem',
                  height: 24,
                }}
              />
            </Grid>
          </Grid>
        </Paper>

        <Grid container spacing={1.75} sx={{ mb: 1.75 }}>
          <Grid item xs={12} md={6}>
            <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: '12px', bgcolor: '#FFFFFF', height: '100%' }}>
              <Typography
                variant="subtitle2"
                sx={{ fontWeight: 800, color: '#0A2558', textTransform: 'uppercase', letterSpacing: 0.4, mb: 0.75, fontSize: '0.8rem' }}
              >
                Vendor / User Details
              </Typography>
              <Divider sx={{ mb: 1 }} />
              <InfoRow label="Name" value={d.vendorName} />
              <InfoRow label="Vendor Code" value={d.memberCode} />
              <InfoRow label="Member ID" value={d.memberId} mono />
              <InfoRow label="Mobile" value={d.mobile} />
              <InfoRow label="Email" value={d.email} />
              <InfoRow label="PAN / Aadhaar" value={`${d.pan} / ${d.aadhaar}`} mono />
              <InfoRow label="Address" value={d.address} />
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: '12px', bgcolor: '#FFFFFF', height: '100%' }}>
              <Typography
                variant="subtitle2"
                sx={{ fontWeight: 800, color: '#0A2558', textTransform: 'uppercase', letterSpacing: 0.4, mb: 0.75, fontSize: '0.8rem' }}
              >
                Bank &amp; Payment Details
              </Typography>
              <Divider sx={{ mb: 1 }} />
              <InfoRow label="Account Holder" value={d.accountHolder} />
              <InfoRow label="Bank Name" value={d.bankName} />
              <InfoRow label="Account No." value={d.accountNumber} mono />
              <InfoRow label="IFSC Code" value={d.ifscCode} mono />
              <InfoRow label="UPI ID" value={d.upiId} />
              {transaction.reference_no ? (
                <InfoRow label="Batch / Ref No." value={transaction.reference_no} mono />
              ) : null}
            </Paper>
          </Grid>
        </Grid>

        <Paper variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: '12px', bgcolor: '#FFFFFF', mb: 1.75 }}>
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 800, color: '#0A2558', textTransform: 'uppercase', letterSpacing: 0.4, mb: 0.75, fontSize: '0.8rem' }}
          >
            Payout Summary
          </Typography>
          <Divider sx={{ mb: 1 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.45 }}>
            <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600 }}>
              Gross Withdrawal Amount
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>
              â‚¹{d.gross.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.45 }}>
            <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600 }}>
              Deduction / TDS
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#0F172A' }}>
              â‚¹{d.deduction.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
          <Divider sx={{ my: 1 }} />
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              p: 1.25,
              borderRadius: '8px',
              bgcolor: '#ECFDF5',
              border: '1px solid #A7F3D0',
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 900, color: '#065F46', fontSize: { xs: '0.92rem', sm: '1rem' } }}>
              Net Amount Paid
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 900, color: '#15803D', fontSize: { xs: '1.05rem', sm: '1.25rem' } }}>
              â‚¹{d.net.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#9A3412', fontWeight: 700 }}>
            Amount in Words: {amountToIndianWords(d.net)}
          </Typography>
        </Paper>

        <Paper
          variant="outlined"
          sx={{
            p: { xs: 1.5, sm: 1.75 },
            borderRadius: '10px',
            bgcolor: '#FFFBEB',
            borderColor: '#FDE68A',
            borderLeft: '4px solid #FE8001',
          }}
        >
          <Typography variant="caption" sx={{ color: '#B45309', fontWeight: 800, display: 'block', mb: 0.35 }}>
            ADMIN REMARKS
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: d.remarks ? '#0F172A' : '#64748B',
              fontStyle: d.remarks ? 'normal' : 'italic',
              fontWeight: d.remarks ? 600 : 400,
              whiteSpace: 'pre-wrap',
            }}
          >
            {d.remarks || 'No remarks added during payout approval.'}
          </Typography>
        </Paper>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 1.5, sm: 3 },
          py: { xs: 1.25, sm: 1.75 },
          bgcolor: '#FFFFFF',
          borderTop: '1px solid #E2E8F0',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 1,
          '& > :not(style) ~ :not(style)': { ml: { xs: 0, sm: 1 } },
        }}
      >
        <Box sx={{ display: 'flex', gap: 1, width: { xs: '100%', sm: 'auto' }, flex: { sm: 1 }, justifyContent: { sm: 'flex-end' } }}>
          <Button
            onClick={() => downloadVoucherAsPng(transaction)}
            variant="contained"
            startIcon={<DownloadIcon />}
            fullWidth={isMobile}
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              borderRadius: '10px',
              minHeight: 42,
              bgcolor: '#FE8001',
              '&:hover': { bgcolor: '#E06F00' },
            }}
          >
            Download
          </Button>
          <Button
            onClick={() => openPrintableVoucherTab(transaction)}
            variant="contained"
            startIcon={<PrintIcon />}
            fullWidth={isMobile}
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              borderRadius: '10px',
              minHeight: 42,
              bgcolor: '#0A2558',
              '&:hover': { bgcolor: '#123678' },
            }}
          >
            Print / PDF
          </Button>
        </Box>
        <Button
          onClick={onClose}
          variant="outlined"
          fullWidth={isMobile}
          sx={{
            textTransform: 'none',
            fontWeight: 700,
            borderRadius: '10px',
            minHeight: 40,
            color: '#475569',
            borderColor: '#CBD5E1',
          }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PayoutVoucherDialog;

*/
