// Payout Withdrawal Voucher Slip — Blusky Micro Service Format
// NOTE: Previous E-Shopy Payout Voucher code is preserved (commented out) in ./PayoutVoucher.eshopy.backup.tsx

import React from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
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

  return `${parts.join(' ')} Rupees Only`;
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
  const accountNumber = member.account_number || memberId || memberCode || '-';
  const accountHolder = member.accountName || vendorName;
  const { gross, deduction, net } = getPayoutAmounts(tx);
  const payoutDate =
    getFormattedDate(tx?.approved_at || tx?.transaction_date || tx?.updatedAt || tx?.createdAt) || '-';
  const voucherNo = String(tx?.receipt_no || '-');
  const remarks = tx?.remarks ? String(tx.remarks).trim() : '';
  const amountWords = amountToIndianWords(net);

  return {
    vendorName,
    memberCode,
    memberId,
    accountNumber,
    accountHolder,
    gross,
    deduction,
    net,
    payoutDate,
    voucherNo,
    remarks,
    amountWords,
  };
};

const drawDottedLine = (ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number) => {
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([2.5, 4.5]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
};

/**
 * Downloads the exact Blusky Micro Service Deposit Withdrawal Form slip as a high-res PNG.
 * Works reliably on Android Chrome, iOS Safari, and Desktop browsers.
 */
export const downloadVoucherAsPng = async (tx: any): Promise<void> => {
  if (!tx) return;
  const d = extractVoucherDetails(tx);
  const W = 1200;
  const H = 680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    toast.error('Unable to download voucher.');
    return;
  }

  // Paper background
  ctx.fillStyle = '#FCFBF7';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  // Company Title + Head Office Address
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.font = '900 32px Arial, sans-serif';
  ctx.fillText('BLUSKY MICRO SERVICE', 620, 74);

  ctx.fillStyle = '#1E293B';
  ctx.font = '600 15px Arial, sans-serif';
  ctx.fillText(
    'Head Office: D-10, THIRD FLOOR, GANESH NAGAR, PANDAV NAGAR COMPLEX, East Delhi, New Delhi, Delhi, India - 110092',
    620,
    108
  );

  // Pill Box: DEPOSIT WITHDRAWAL FORM
  const pillW = 390;
  const pillH = 38;
  const pillX = (W - pillW) / 2;
  const pillY = 136;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 19);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 19px Arial, sans-serif';
  ctx.fillText('DEPOSIT WITHDRAWAL FORM', W / 2, pillY + 26);

  ctx.font = '800 19px Arial, sans-serif';
  ctx.fillText('PAY SELF', W / 2, pillY + 66);

  // Receipt No. (Red stamped) & Date row
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 22px Arial, sans-serif';
  ctx.fillText('Receipt No.', 60, 250);
  drawDottedLine(ctx, 188, 252, 390);

  // Red stamped receipt number
  ctx.fillStyle = '#DC2626';
  ctx.font = '800 26px "Courier New", monospace';
  ctx.fillText(d.voucherNo, 202, 245);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 21px Arial, sans-serif';
  ctx.fillText('Date', 860, 250);
  drawDottedLine(ctx, 916, 252, 1138);
  ctx.font = '700 20px "Courier New", monospace';
  ctx.fillText(d.payoutDate, 932, 245);

  // Dotted Fields
  const drawField = (label: string, val: string, y: number, labelW: number) => {
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 21px Arial, sans-serif';
    ctx.fillText(label, 60, y);
    drawDottedLine(ctx, 60 + labelW, y + 3, 1138);
    ctx.fillStyle = '#0A2558';
    ctx.font = '700 21px "Courier New", monospace';
    ctx.fillText(val || '-', 72 + labelW, y - 4);
  };

  drawField('Account No.', `${d.accountNumber}${d.memberCode && d.memberCode !== '-' ? `  (${d.memberCode})` : ''}`, 310, 132);
  drawField('A/c Holder Name', d.accountHolder || d.vendorName, 368, 178);

  // Rupees in words (with second dotted line like the slip)
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 21px Arial, sans-serif';
  ctx.fillText('Rupees', 60, 426);
  drawDottedLine(ctx, 146, 429, 1138);
  drawDottedLine(ctx, 60, 476, 1138);

  ctx.fillStyle = '#0A2558';
  ctx.font = '700 20px "Courier New", monospace';
  const words = d.amountWords;
  if (words.length > 56) {
    const splitAt = words.lastIndexOf(' ', 56);
    const line1 = splitAt > 0 ? words.slice(0, splitAt) : words.slice(0, 56);
    const line2 = splitAt > 0 ? words.slice(splitAt + 1) : words.slice(56);
    ctx.fillText(line1, 158, 420);
    ctx.fillText(line2, 72, 469);
  } else {
    ctx.fillText(words, 158, 420);
  }

  // Optional Remarks line if present
  if (d.remarks) {
    drawField('Remarks', d.remarks, 524, 102);
  }

  // Bottom Row: ₹ [ amount box ] + Clerk + Depositor
  ctx.fillStyle = '#0F172A';
  ctx.font = '900 44px Arial, sans-serif';
  ctx.fillText('₹', 62, 608);

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(104, 562, 260, 58);

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 26px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${d.net.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    234,
    600
  );

  // Clerk & Depositor lines
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(520, 598);
  ctx.lineTo(760, 598);
  ctx.moveTo(880, 598);
  ctx.lineTo(1120, 598);
  ctx.stroke();

  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillText('Clerk', 640, 628);
  ctx.fillText('Depositor', 1000, 628);
  ctx.textAlign = 'left';

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        toast.error('Could not download voucher.');
        resolve();
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Blusky-Voucher-${d.voucherNo}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success(`Voucher ${d.voucherNo} downloaded`);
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

const renderSlipHtml = (tx: any): string => {
  const d = extractVoucherDetails(tx);
  return `
  <div class="slip-row">
    <div class="slip-stub"></div>
    <div class="slip">
      <div class="header">
        <div class="title-block">
          <h1>BLUSKY MICRO SERVICE</h1>
          <p><strong>Head Office:</strong> D-10, THIRD FLOOR, GANESH NAGAR, PANDAV NAGAR COMPLEX, East Delhi, New Delhi, Delhi, India - 110092</p>
        </div>
      </div>

      <div class="pill-wrap">
        <div class="pill">DEPOSIT WITHDRAWAL FORM</div>
        <div class="pay-self">PAY SELF</div>
      </div>

      <div class="top-meta">
        <div class="meta-item">
          <span>Receipt No.</span>
          <span class="dots receipt-red">${escapeHtml(d.voucherNo)}</span>
        </div>
        <div class="meta-item">
          <span>Date</span>
          <span class="dots">${escapeHtml(d.payoutDate)}</span>
        </div>
      </div>

      <div class="field-row">
        <span class="field-label">Account No.</span>
        <span class="field-line">${escapeHtml(d.accountNumber)}${d.memberCode && d.memberCode !== '-' ? ` (${escapeHtml(d.memberCode)})` : ''}</span>
      </div>

      <div class="field-row">
        <span class="field-label">A/c Holder Name</span>
        <span class="field-line">${escapeHtml(d.accountHolder || d.vendorName)}</span>
      </div>

      <div class="field-row" style="margin-bottom: 4px;">
        <span class="field-label">Rupees</span>
        <span class="field-line">${escapeHtml(d.amountWords)}</span>
      </div>
      <div class="extra-line"></div>

      ${d.remarks ? `<div class="field-row" style="margin-bottom: 4px;"><span class="field-label">Remarks</span><span class="field-line">${escapeHtml(d.remarks)}</span></div>` : ''}

      <div class="bottom-row">
        <div class="amount-wrap">
          <span class="rupee-sym">₹</span>
          <div class="amount-box">${d.net.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        </div>
        <div class="sig-group">
          <div class="sig">
            <div class="sig-line"></div>
            <div class="sig-label">Clerk</div>
          </div>
          <div class="sig">
            <div class="sig-line"></div>
            <div class="sig-label">Depositor</div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
};

/**
 * Opens an A4 Portrait sheet with up to 3 compact withdrawal slips per page (paper-saving layout).
 */
export const openPrintableVoucherSheet = (transactions: any[]) => {
  const list = (transactions || []).filter(Boolean);
  if (list.length === 0) return;

  // Group into pages of 3 slips each
  const pages: any[][] = [];
  for (let i = 0; i < list.length; i += 3) {
    pages.push(list.slice(i, i + 3));
  }

  const pagesHtml = pages
    .map(
      (chunk, pageIdx) => `
    <div class="a4-page${pageIdx < pages.length - 1 ? ' page-break' : ''}">
      ${chunk.map((tx) => renderSlipHtml(tx)).join('\n      <div class="cut-guide"></div>\n')}
    </div>`
    )
    .join('\n');

  const firstNo = extractVoucherDetails(list[0]).voucherNo;
  const titleText =
    list.length === 1 ? `Withdrawal Voucher — ${firstNo}` : `Withdrawal Vouchers (${list.length} Slips)`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(titleText)}</title>
  <style>
    @page { size: A4 portrait; margin: 6mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 12px 8px;
      font-family: Arial, Helvetica, sans-serif;
      background: #e2e8f0;
      color: #0f172a;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      max-width: 198mm;
      margin: 0 auto 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .toolbar-info {
      font-size: 12.5px;
      font-weight: 700;
      color: #0c2340;
    }
    .btn-print {
      border: none;
      background: #0c2340;
      color: #ffffff;
      font-weight: 700;
      font-size: 13px;
      padding: 8px 18px;
      border-radius: 6px;
      cursor: pointer;
    }
    .a4-page {
      width: 198mm;
      margin: 0 auto 14px;
      background: #ffffff;
      padding: 2mm;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
      display: flex;
      flex-direction: column;
      gap: 2.5mm;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
    }
    .cut-guide {
      border-top: 1px dashed #94a3b8;
      width: 100%;
    }
    .slip-row {
      display: flex;
      align-items: stretch;
      height: 89mm;
      background: #fcfbf7;
      border: 1.5px solid #1e293b;
      overflow: hidden;
    }
    .slip-stub {
      width: 11mm;
      border-right: 1.5px dashed #64748b;
      background: #f8fafc;
      flex-shrink: 0;
    }
    .slip {
      flex: 1;
      padding: 6px 14px 8px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-width: 0;
    }
    .header {
      text-align: center;
      margin-bottom: 2px;
    }
    .title-block h1 {
      margin: 0;
      font-size: 15px;
      font-weight: 900;
      letter-spacing: 0.4px;
      color: #0f172a;
    }
    .title-block p {
      margin: 2px 0 0;
      font-size: 8.5px;
      font-weight: 600;
      color: #1e293b;
      line-height: 1.25;
    }
    .pill-wrap { text-align: center; margin: 2px 0 4px; }
    .pill {
      display: inline-block;
      border: 1.4px solid #0f172a;
      border-radius: 999px;
      padding: 2px 18px;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.5px;
    }
    .pay-self {
      margin-top: 2px;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.4px;
    }
    .top-meta {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 12px;
      margin-bottom: 4px;
    }
    .meta-item { display: flex; align-items: baseline; gap: 6px; font-size: 11px; font-weight: 700; }
    .dots {
      display: inline-block;
      min-width: 95px;
      border-bottom: 1.5px dotted #334155;
      padding: 0 6px 1px;
      font-family: "Courier New", monospace;
    }
    .receipt-red {
      color: #dc2626;
      font-size: 14px;
      font-weight: 900;
      letter-spacing: 0.6px;
    }
    .field-row {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-bottom: 5px;
      font-size: 11px;
      font-weight: 600;
    }
    .field-label { white-space: nowrap; }
    .field-line {
      flex: 1;
      border-bottom: 1.5px dotted #334155;
      padding: 0 6px 1px;
      font-family: "Courier New", monospace;
      font-weight: 700;
      color: #0a2558;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .extra-line {
      height: 11px;
      border-bottom: 1.5px dotted #334155;
      margin-bottom: 5px;
    }
    .bottom-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 14px;
      margin-top: 4px;
    }
    .amount-wrap { display: flex; align-items: center; gap: 6px; }
    .rupee-sym { font-size: 20px; font-weight: 900; line-height: 1; }
    .amount-box {
      min-width: 125px;
      height: 26px;
      border: 1.6px solid #0f172a;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: "Courier New", monospace;
      font-size: 13.5px;
      font-weight: 900;
      padding: 0 8px;
      background: #ffffff;
    }
    .sig-group { display: flex; gap: 28px; }
    .sig { text-align: center; min-width: 105px; }
    .sig-line { border-top: 1.4px solid #0f172a; margin-bottom: 3px; }
    .sig-label { font-size: 10.5px; font-weight: 700; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none; }
      .a4-page { box-shadow: none; margin: 0; padding: 0; width: 100%; }
    }
    @media (max-width: 640px) {
      .a4-page { width: 100%; padding: 6px; }
      .slip-row { height: auto; min-height: 240px; }
      .slip-stub { width: 14px; }
      .title-block h1 { font-size: 13px; }
      .sig-group { gap: 14px; }
      .sig { min-width: 78px; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span class="toolbar-info">${list.length} Voucher${list.length > 1 ? 's' : ''} • ${pages.length} A4 Page${pages.length > 1 ? 's' : ''} (3 Slips per Page)</span>
    <button class="btn-print" onclick="window.print()">Print / Save PDF</button>
  </div>
  ${pagesHtml}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  window.open(blobUrl, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
};

export const openPrintableVoucherTab = (tx: any) => {
  if (!tx) return;
  openPrintableVoucherSheet([tx]);
};

interface PayoutVoucherDialogProps {
  open: boolean;
  onClose: () => void;
  transaction: any;
}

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
          borderRadius: isMobile ? 0 : '14px',
          overflow: 'hidden',
          m: isMobile ? 0 : 2,
        },
      }}
    >
      <DialogTitle
        sx={{
          bgcolor: '#0c2340',
          color: '#FFFFFF',
          p: { xs: 1.5, sm: 2 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 800, fontSize: { xs: '0.95rem', sm: '1.05rem' } }}>
            Withdrawal Voucher
          </Typography>
          <Typography variant="caption" sx={{ color: '#FCA5A5', fontFamily: 'monospace', fontWeight: 800 }}>
            Receipt No. {d.voucherNo}
          </Typography>
        </Box>

        <IconButton onClick={onClose} size="small" sx={{ color: '#FFFFFF' }} aria-label="Close voucher">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 1.25, sm: 2.5 }, bgcolor: '#E2E8F0' }}>
        <Paper
          elevation={2}
          sx={{
            bgcolor: '#FCFBF7',
            border: '2px solid #1E293B',
            borderRadius: '4px',
            p: { xs: 1.75, sm: 3.5 },
            color: '#0F172A',
          }}
        >
          {/* Slip Header: BLUSKY MICRO SERVICE (logo left blank) */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.25, sm: 2 }, mb: 1.25 }}>
            <Box sx={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
              <Typography
                sx={{
                  fontWeight: 900,
                  fontSize: { xs: '0.95rem', sm: '1.35rem' },
                  letterSpacing: '0.4px',
                  color: '#0F172A',
                  lineHeight: 1.15,
                }}
              >
                BLUSKY MICRO SERVICE
              </Typography>
              <Typography sx={{ fontSize: { xs: '0.64rem', sm: '0.76rem' }, fontWeight: 500, color: '#1E293B', mt: 0.4, lineHeight: 1.35 }}>
                <strong>Head Office:</strong> D-10, THIRD FLOOR, GANESH NAGAR, PANDAV NAGAR COMPLEX, East Delhi, New Delhi, Delhi, India - 110092
              </Typography>
            </Box>
          </Box>

          {/* Capsule Pill: DEPOSIT WITHDRAWAL FORM + PAY SELF */}
          <Box sx={{ textAlign: 'center', my: { xs: 1.25, sm: 1.75 } }}>
            <Box
              sx={{
                display: 'inline-block',
                border: '1.8px solid #0F172A',
                borderRadius: '999px',
                px: { xs: 2, sm: 3.5 },
                py: 0.4,
                fontWeight: 800,
                fontSize: { xs: '0.75rem', sm: '0.9rem' },
                letterSpacing: '0.5px',
              }}
            >
              DEPOSIT WITHDRAWAL FORM
            </Box>
            <Typography sx={{ mt: 0.6, fontWeight: 800, fontSize: { xs: '0.78rem', sm: '0.92rem' } }}>
              PAY SELF
            </Typography>
          </Box>

          {/* No. (Red stamped) & Date Row */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              flexWrap: 'wrap',
              gap: 1.5,
              mb: 2,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
              <Typography sx={{ fontWeight: 700, fontSize: { xs: '0.85rem', sm: '0.95rem' }, whiteSpace: 'nowrap' }}>
                Receipt No.
              </Typography>
              <Box
                sx={{
                  minWidth: { xs: 105, sm: 145 },
                  borderBottom: '2px dotted #334155',
                  px: 1,
                  pb: 0.2,
                  color: '#DC2626',
                  fontFamily: 'monospace',
                  fontWeight: 900,
                  fontSize: { xs: '1rem', sm: '1.2rem' },
                  letterSpacing: '0.8px',
                }}
              >
                {d.voucherNo}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
              <Typography sx={{ fontWeight: 700, fontSize: { xs: '0.85rem', sm: '0.95rem' } }}>Date</Typography>
              <Box
                sx={{
                  minWidth: { xs: 105, sm: 145 },
                  borderBottom: '2px dotted #334155',
                  px: 1,
                  pb: 0.2,
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  fontSize: { xs: '0.85rem', sm: '0.95rem' },
                }}
              >
                {d.payoutDate}
              </Box>
            </Box>
          </Box>

          {/* Dotted Form Rows */}
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1.75 }}>
            <Typography sx={{ fontWeight: 600, fontSize: { xs: '0.82rem', sm: '0.95rem' }, whiteSpace: 'nowrap' }}>
              Account No.
            </Typography>
            <Box
              sx={{
                flex: 1,
                borderBottom: '2px dotted #334155',
                px: 1,
                pb: 0.2,
                fontFamily: 'monospace',
                fontWeight: 700,
                color: '#0A2558',
                fontSize: { xs: '0.82rem', sm: '0.95rem' },
                wordBreak: 'break-word',
              }}
            >
              {d.accountNumber}
              {d.memberCode && d.memberCode !== '-' ? ` (${d.memberCode})` : ''}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1.75 }}>
            <Typography sx={{ fontWeight: 600, fontSize: { xs: '0.82rem', sm: '0.95rem' }, whiteSpace: 'nowrap' }}>
              A/c Holder Name
            </Typography>
            <Box
              sx={{
                flex: 1,
                borderBottom: '2px dotted #334155',
                px: 1,
                pb: 0.2,
                fontFamily: 'monospace',
                fontWeight: 700,
                color: '#0A2558',
                fontSize: { xs: '0.82rem', sm: '0.95rem' },
                wordBreak: 'break-word',
              }}
            >
              {d.accountHolder || d.vendorName}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
            <Typography sx={{ fontWeight: 600, fontSize: { xs: '0.82rem', sm: '0.95rem' }, whiteSpace: 'nowrap' }}>
              Rupees
            </Typography>
            <Box
              sx={{
                flex: 1,
                borderBottom: '2px dotted #334155',
                px: 1,
                pb: 0.2,
                fontFamily: 'monospace',
                fontWeight: 700,
                color: '#0A2558',
                fontSize: { xs: '0.82rem', sm: '0.95rem' },
                wordBreak: 'break-word',
              }}
            >
              {d.amountWords}
            </Box>
          </Box>
          <Box sx={{ height: 18, borderBottom: '2px dotted #334155', mb: 1.75 }} />

          {d.remarks ? (
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 2 }}>
              <Typography sx={{ fontWeight: 600, fontSize: { xs: '0.82rem', sm: '0.95rem' }, whiteSpace: 'nowrap' }}>
                Remarks
              </Typography>
              <Box
                sx={{
                  flex: 1,
                  borderBottom: '2px dotted #334155',
                  px: 1,
                  pb: 0.2,
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  color: '#0A2558',
                  fontSize: { xs: '0.82rem', sm: '0.95rem' },
                  wordBreak: 'break-word',
                }}
              >
                {d.remarks}
              </Box>
            </Box>
          ) : null}

          {/* Bottom Row: ₹ [ amount ] + Clerk + Depositor */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: 2.5,
              mt: 3,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography sx={{ fontWeight: 900, fontSize: { xs: '1.5rem', sm: '2rem' }, lineHeight: 1 }}>
                ₹
              </Typography>
              <Box
                sx={{
                  minWidth: { xs: 140, sm: 185 },
                  height: { xs: 38, sm: 44 },
                  border: '2px solid #0F172A',
                  bgcolor: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'monospace',
                  fontWeight: 900,
                  fontSize: { xs: '1rem', sm: '1.2rem' },
                  px: 1.5,
                }}
              >
                {d.net.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', gap: { xs: 3, sm: 6 }, flexWrap: 'wrap', ml: 'auto' }}>
              <Box sx={{ textAlign: 'center', minWidth: { xs: 100, sm: 135 } }}>
                <Box sx={{ borderTop: '1.6px solid #0F172A', mb: 0.5 }} />
                <Typography sx={{ fontSize: { xs: '0.78rem', sm: '0.88rem' }, fontWeight: 700 }}>Clerk</Typography>
              </Box>
              <Box sx={{ textAlign: 'center', minWidth: { xs: 100, sm: 135 } }}>
                <Box sx={{ borderTop: '1.6px solid #0F172A', mb: 0.5 }} />
                <Typography sx={{ fontSize: { xs: '0.78rem', sm: '0.88rem' }, fontWeight: 700 }}>Depositor</Typography>
              </Box>
            </Box>
          </Box>
        </Paper>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 1.5, sm: 3 },
          py: { xs: 1.25, sm: 1.5 },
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
              bgcolor: '#0c2340',
              '&:hover': { bgcolor: '#163a66' },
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
