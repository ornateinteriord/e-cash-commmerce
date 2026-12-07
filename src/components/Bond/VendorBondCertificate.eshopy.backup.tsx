// Previous E-Shopy FD Bond code preserved (commented out for future use)
/*
import React from 'react';
import moment from 'moment';
import {
  Box,
  Button,
  Paper,
  Typography,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import StorefrontIcon from '@mui/icons-material/Storefront';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import PrintIcon from '@mui/icons-material/Print';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import GroupsIcon from '@mui/icons-material/Groups';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { getFormattedDate } from '../../utils/common';
import type { IncomeCategoryKey } from '../../pages/Admin-Pages/Members/VendorOverview';

export interface VendorBondViewModel {
  certificateNo: string;
  vendorCode: string;
  vendorId: string;
  vendorName: string;
  dob: string;
  fatherOrSpouse: string;
  address: string;
  activationDate: string;
  packagePlan: string;
  packageAmount: number;
  totalPackageValue: number;
  isNonIncome: boolean;
  targetDays: number;
  dailyAmount: number;
  dailyRateText: string;
  aadhaarNo: string;
  panNo: string;
  kycStatus: string;
  bankSummary: string;
  sponsorText: string;
  rankLevel: number;
  tokens: number;
  directCount: number;
  nomineeName: string;
  nomineeRelation: string;
  totalRoiAfterTerm: number;
  totalRoiWords: string;
  completionDate: string;
  branchCode: string;
  branchName: string;
  profilePhoto: string;
  memberSignature: string;
}

const formatINR = (amount: number, showDecimals = true): string => {
  const num = Number(amount || 0);
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
};

const numberToWords = (num: number): string => {
  const clean = Math.round(Number(num || 0));
  if (clean <= 0) return 'Zero Rupees Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven',
    'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen',
    'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const convert = (n: number): string => {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ` ${ones[n % 10]}` : '');
    if (n < 1000) return `${ones[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${convert(n % 100)}` : ''}`;
    if (n < 100000) return `${convert(Math.floor(n / 1000))} Thousand${n % 1000 ? ` ${convert(n % 1000)}` : ''}`;
    if (n < 10000000) return `${convert(Math.floor(n / 100000))} Lakh${n % 100000 ? ` ${convert(n % 100000)}` : ''}`;
    return `${convert(Math.floor(n / 10000000))} Crore${n % 10000000 ? ` ${convert(n % 10000000)}` : ''}`;
  };
  return `${convert(clean)} Rupees Only`;
};

const escapeHtml = (val: unknown): string =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const parseMoment = (raw: any): moment.Moment | null => {
  if (!raw) return null;
  const m = moment(raw, [moment.ISO_8601, 'YYYY-MM-DD', 'DD/MM/YYYY', 'DD-MM-YYYY'], true);
  if (m.isValid()) return m;
  const fallback = moment(new Date(raw));
  return fallback.isValid() ? fallback : null;
};

// Light-gray full-page repeating "FD BOND" tiled SVG watermark
const ESHOPY_WATERMARK_SVG_URI = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="115" viewBox="0 0 200 115">
    <text x="100" y="62" text-anchor="middle" transform="rotate(-24 100 62)"
      font-family="Arial Black, Roboto, sans-serif" font-size="18" font-weight="900"
      letter-spacing="4" fill="#94a3b8" fill-opacity="0.18">FD BOND</text>
  </svg>`
)}")`;

export const buildVendorBondViewModel = (vendor: any): VendorBondViewModel => {
  const vendorId = String(vendor?.Member_id || vendor?.member_id || '-').trim();
  const vendorCode = String(vendor?.member_code || vendorId).trim();
  const vendorName = String(vendor?.Name || vendor?.name || 'Vendor').trim();
  const packageAmount = Number(vendor?.package_value || vendor?.amount || 0);
  const totalPackageValue = Number(vendor?.total_package_value || packageAmount || 0);
  const packagePlanRaw = String(vendor?.spackage || (packageAmount > 0 ? `PKG-${packageAmount}` : 'Standard Vendor'));
  const isNonIncome =
    Boolean(vendor?.is_non_income) ||
    packagePlanRaw.toLowerCase().includes('non income') ||
    packagePlanRaw.toLowerCase().includes('nonincome');

  const targetDays = isNonIncome ? 0 : (Number(vendor?.roi_payout_target) || 400);
  const dailyAmount = isNonIncome
    ? 0
    : (Number(vendor?.roi_daily_amount) || Math.round(packageAmount * 0.005 * 100) / 100);

  const rawStart = vendor?.roi_start_date || vendor?.Date_of_joining || vendor?.createdAt;
  const startMoment = parseMoment(rawStart);
  const completionDate =
    !isNonIncome && startMoment && targetDays > 0
      ? startMoment.clone().add(targetDays, 'days').format('DD MMM , YYYY')
      : isNonIncome
      ? 'Non-Income Plan'
      : 'N/A';

  const totalRoiAfterTerm = isNonIncome
    ? 0
    : (dailyAmount > 0 && targetDays > 0 ? Math.round(dailyAmount * targetDays * 100) / 100 : totalPackageValue * 2);

  const addressParts = [vendor?.address, vendor?.city, vendor?.state, vendor?.pincode]
    .map((p) => String(p || '').trim())
    .filter(Boolean);

  const acNo = String(vendor?.account_number || '').trim();
  const bankName = String(vendor?.bank_name || '').trim();
  const ifsc = String(vendor?.ifsc_code || '').trim();
  const upi = String(vendor?.upi_id || '').trim();
  const bankSummary = bankName
    ? `${bankName}${acNo ? ` â€¢ A/C ${acNo}` : ''}${ifsc ? ` (${ifsc})` : ''}`
    : upi
    ? `UPI: ${upi}`
    : 'Pending KYC';

  const sponsorCode = String(vendor?.Sponsor_code || vendor?.sponsor_id || vendor?.introducer || '').trim();
  const sponsorName = String(vendor?.Sponsor_name || vendor?.introducer_name || '').trim();
  const sponsorText = sponsorCode
    ? `${sponsorName ? `${sponsorName} ` : ''}(${sponsorCode})`
    : 'Root / Top Vendor';

  const directCount = Array.isArray(vendor?.direct_referrals) ? vendor.direct_referrals.length : 0;

  return {
    certificateNo: `ESH-BND-${vendorCode}`,
    vendorCode,
    vendorId,
    vendorName,
    dob: vendor?.dob ? getFormattedDate(vendor.dob) : 'Not Provided',
    fatherOrSpouse: String(vendor?.Father_name || vendor?.father_name || 'Not Provided'),
    address: addressParts.join(', ') || 'Not Provided',
    activationDate: getFormattedDate(vendor?.Date_of_joining || vendor?.roi_start_date || vendor?.createdAt),
    packagePlan: isNonIncome ? `${packagePlanRaw}` : `${packagePlanRaw} / ${targetDays} Days`,
    packageAmount,
    totalPackageValue,
    isNonIncome,
    targetDays,
    dailyAmount,
    dailyRateText: isNonIncome ? '0.00% (Non-Income)' : `0.50% / day (â‚¹ ${formatINR(dailyAmount)})`,
    aadhaarNo: String(vendor?.aadharcard_no || 'Pending KYC'),
    panNo: String(vendor?.Pan_no || vendor?.pan_no || 'Pending KYC'),
    kycStatus: String(vendor?.kycStatus || 'PENDING'),
    bankSummary,
    sponsorText,
    rankLevel: Number(vendor?.level ?? vendor?.rank_level ?? 0) || 0,
    tokens: Number(vendor?.token ?? vendor?.tokens ?? vendor?.referral_tokens ?? 0) || 0,
    directCount,
    nomineeName: String(vendor?.Nominee_name || vendor?.nominee || 'Not Specified'),
    nomineeRelation: String(vendor?.Nominee_Relation || vendor?.relation || 'N/A'),
    totalRoiAfterTerm,
    totalRoiWords: numberToWords(totalRoiAfterTerm),
    completionDate,
    branchCode: String(vendor?.branch_id || '001'),
    branchName: 'UDUPI',
    profilePhoto: String(vendor?.profile_image || vendor?.profileImage || vendor?.member_image || ''),
    memberSignature: String(vendor?.member_signature || ''),
  };
};

// â”€â”€â”€ Official 3D-Styled E-Shopy Stamp SVG â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const buildEshopyStampSvg = (size = 112): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="${size}" height="${size}">
  <defs>
    <radialGradient id="stampGrad" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="70%" stop-color="#fff7ed"/>
      <stop offset="100%" stop-color="#fed7aa" stop-opacity="0.45"/>
    </radialGradient>
    <path id="eshopy-ts" d="M 24,80 A 56,56 0 0,1 136,80"/>
    <path id="eshopy-bs" d="M 28,80 A 52,52 0 0,0 132,80"/>
  </defs>
  <circle cx="80" cy="80" r="73" fill="url(#stampGrad)" stroke="#0A2558" stroke-width="2.5"/>
  <circle cx="80" cy="80" r="66" fill="none" stroke="#FE8001" stroke-width="1.6" stroke-dasharray="3,2"/>
  <circle cx="80" cy="80" r="47" fill="none" stroke="#0A2558" stroke-width="1.4"/>
  <text font-size="8.4" fill="#0A2558" font-family="Arial Black, sans-serif" font-weight="900" letter-spacing="0.8">
    <textPath href="#eshopy-ts" startOffset="50%" text-anchor="middle">E SHOPY COMMERCE</textPath>
  </text>
  <text font-size="8" fill="#EA580C" font-family="Arial Black, sans-serif" font-weight="900" letter-spacing="1">
    <textPath href="#eshopy-bs" startOffset="50%" text-anchor="middle">UDUPI - 576101</textPath>
  </text>
  <text x="23" y="83" text-anchor="middle" fill="#FE8001" font-size="11">â˜…</text>
  <text x="137" y="83" text-anchor="middle" fill="#FE8001" font-size="11">â˜…</text>
  <text x="80" y="78" text-anchor="middle" fill="#0A2558" font-size="17" font-weight="900" font-family="Arial Black, sans-serif">E SHOPY</text>
  <text x="80" y="94" text-anchor="middle" fill="#EA580C" font-size="7.5" font-weight="800" font-family="Arial, sans-serif" letter-spacing="1.4">VERIFIED</text>
</svg>`;

const buildGrowthBarsSvg = (): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 85" width="96" height="74">
  <defs>
    <linearGradient id="bar1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#cbd5e1"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient>
    <linearGradient id="bar2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fdba74"/><stop offset="100%" stop-color="#f97316"/></linearGradient>
    <linearGradient id="bar3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#0A2558"/></linearGradient>
  </defs>
  <g opacity="0.24">
    <rect x="10" y="50" width="16" height="28" rx="3" fill="url(#bar1)"/>
    <rect x="34" y="38" width="16" height="40" rx="3" fill="url(#bar2)"/>
    <rect x="58" y="25" width="16" height="53" rx="3" fill="url(#bar2)"/>
    <rect x="82" y="10" width="16" height="68" rx="3" fill="url(#bar3)"/>
    <path d="M12 42 Q 46 34 90 6" fill="none" stroke="#EA580C" stroke-width="3" stroke-linecap="round"/>
    <polygon points="90,6 81,7 87,14" fill="#EA580C"/>
  </g>
</svg>`;

const toDataUrlSafe = async (url: string): Promise<string> => {
  if (!url) return '';
  try {
    const res = await fetch(url);
    if (!res.ok) return url;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
};

// â”€â”€â”€ Print-ready A4 HTML Generator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export const generateVendorBondHtml = (
  vm: VendorBondViewModel,
  logoSrc: string,
  photoSrc: string,
  sigSrc: string
): string => {
  const stamp = buildEshopyStampSvg(106);
  const bars = buildGrowthBarsSvg();
  const borderRepeatTop = Array.from({ length: 5 }).map(() => '<span>FD BOND</span>').join('');
  const borderRepeatSide = Array.from({ length: 5 }).map(() => '<span>FD BOND</span>').join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>FD Bond â€” ${escapeHtml(vm.vendorName)} (${escapeHtml(vm.vendorCode)})</title>
<link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&family=Dancing+Script:wght@600;700&display=swap" rel="stylesheet">
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Roboto', sans-serif;
    background: #cbd5e1;
    padding: 12px 0;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .actions { display: flex; justify-content: center; gap: 12px; margin-bottom: 12px; }
  .btn-print {
    background: linear-gradient(135deg, #FE8001 0%, #EA580C 100%);
    color: #fff; border: none; padding: 10px 26px; border-radius: 10px;
    font-weight: 800; font-size: 14px; cursor: pointer;
    box-shadow: 0 6px 16px rgba(234,88,12,0.35), inset 0 1px 0 rgba(255,255,255,0.4);
  }
  .sheet {
    width: 210mm; min-height: 297mm; margin: 0 auto; position: relative;
    background: #f8fafc;
    box-shadow: 0 24px 60px rgba(10,37,88,0.26), 0 8px 20px rgba(0,0,0,0.1);
    overflow: hidden;
    display: flex; flex-direction: column;
  }
  /* Full-page light gray repeating FD BOND watermark across entire inside page * /
  .sheet-wm {
    position: absolute; inset: 0; pointer-events: none; z-index: 4;
    background-image: ${ESHOPY_WATERMARK_SVG_URI};
    background-repeat: repeat;
  }
  /* Perimeter light-gray E SHOPY security rails * /
  .rail-top, .rail-bottom {
    height: 22px; background: linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%);
    color: #94a3b8; font-size: 8.5px; font-weight: 900; letter-spacing: 3.5px;
    display: flex; align-items: center; justify-content: space-around; overflow: hidden;
    border-bottom: 1px solid #cbd5e1; z-index: 3; position: relative;
  }
  .rail-bottom { border-bottom: none; border-top: 1px solid #cbd5e1; }
  .rail-left, .rail-right {
    position: absolute; top: 22px; bottom: 22px; width: 20px;
    background: linear-gradient(90deg, #f1f5f9 0%, #e2e8f0 100%);
    border-right: 1px solid #cbd5e1;
    writing-mode: vertical-rl; text-orientation: mixed;
    color: #94a3b8; font-size: 8px; font-weight: 900; letter-spacing: 4px;
    display: flex; align-items: center; justify-content: space-around; overflow: hidden; z-index: 3;
  }
  .rail-right { right: 0; left: auto; border-right: none; border-left: 1px solid #cbd5e1; }
  .inner-frame {
    position: relative; flex: 1; margin: 6px 24px; padding: 14px 18px 0;
    border-radius: 12px;
    border: 2px solid #FE8001;
    outline: 1.5px solid #0A2558; outline-offset: -6px;
    background:
      radial-gradient(circle at 12% 16%, rgba(254,128,1,0.09), transparent 42%),
      radial-gradient(circle at 88% 22%, rgba(10,37,88,0.07), transparent 44%),
      radial-gradient(circle at 50% 88%, rgba(254,128,1,0.08), transparent 48%),
      linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(255,250,244,0.95) 100%);
    box-shadow: inset 0 2px 12px rgba(255,255,255,0.9), 0 12px 30px rgba(10,37,88,0.14);
    display: flex; flex-direction: column; overflow: hidden; z-index: 2;
  }
  .corner-sash {
    position: absolute; top: 0; right: 0; width: 170px; height: 155px; overflow: hidden; pointer-events: none; z-index: 1;
  }
  .corner-sash::before {
    content: ""; position: absolute; top: -48px; right: -48px; width: 200px; height: 96px;
    background: linear-gradient(135deg, #0A2558 52%, #FE8001 52%, #EA580C 100%);
    transform: rotate(35deg);
    box-shadow: 0 6px 14px rgba(0,0,0,0.22);
  }
  .content { position: relative; z-index: 2; display: flex; flex-direction: column; flex: 1; }
  .header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .logo-box {
    width: 126px; padding: 6px 8px; border-radius: 10px;
    background: rgba(255,255,255,0.9); border: 1px solid #fed7aa;
    box-shadow: 0 4px 12px rgba(10,37,88,0.08);
    display: flex; align-items: center; justify-content: center;
  }
  .logo-box img { max-width: 112px; max-height: 48px; object-fit: contain; }
  .company-block { flex: 1; text-align: center; padding-top: 2px; }
  .company-name { font-size: 16.5pt; font-weight: 900; color: #0A2558; letter-spacing: 0.8px; text-shadow: 0 1px 0 rgba(255,255,255,0.9); }
  .company-sub { font-size: 8.5pt; font-weight: 800; color: #EA580C; letter-spacing: 1px; margin-top: 1px; }
  .company-cin { font-size: 7pt; color: #475569; margin-top: 2px; font-weight: 600; }
  .company-addr { font-size: 7.3pt; color: #334155; line-height: 1.35; margin-top: 4px; }
  .photo-wrap { position: relative; width: 92px; flex-shrink: 0; margin-bottom: 14px; }
  .photo-box {
    width: 86px; height: 104px; border-radius: 8px;
    border: 2.5px solid #FE8001; outline: 2px solid #fff;
    background: #fff; overflow: hidden; display: flex; align-items: center; justify-content: center;
    font-size: 8pt; font-weight: 800; color: #94a3b8; text-align: center;
    box-shadow: 0 10px 22px rgba(10,37,88,0.24), 0 3px 8px rgba(0,0,0,0.12);
  }
  .photo-box img { width: 100%; height: 100%; object-fit: cover; }
  .seal-badge {
    position: absolute; right: -8px; bottom: -18px; width: 62px; height: 62px; border-radius: 50%;
    background: conic-gradient(from 140deg, #fbbf24, #fff7ed, #FE8001, #fde68a, #ea580c, #fbbf24);
    border: 2px solid #9a3412;
    box-shadow: 0 6px 14px rgba(0,0,0,0.28), inset 0 2px 4px rgba(255,255,255,0.85);
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; color: #0A2558; font-size: 6pt; font-weight: 900; line-height: 1.15;
  }
  /* 3D Ribbon Banner * /
  .ribbon-wrap { margin: 10px auto 4px; width: 84%; position: relative; }
  .ribbon-banner {
    background: linear-gradient(180deg, #1b428e 0%, #0A2558 55%, #06183d 100%);
    color: #fff; text-align: center; padding: 8px 18px;
    font-size: 13pt; font-weight: 900; letter-spacing: 2.4px;
    border-radius: 6px;
    border-top: 2px solid #fbbf24; border-bottom: 2px solid #FE8001;
    box-shadow: 0 10px 22px rgba(10,37,88,0.28), inset 0 1px 0 rgba(255,255,255,0.35);
    text-shadow: 0 2px 4px rgba(0,0,0,0.45);
  }
  .tagline-row {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    margin: 6px 0 10px; font-size: 7.5pt; font-weight: 800; color: #EA580C; letter-spacing: 2.5px;
  }
  .tagline-row span.line { flex: 1; max-width: 115px; height: 1.5px; background: linear-gradient(90deg, transparent, #FE8001, transparent); }
  .salute { font-size: 10.5pt; font-weight: 800; color: #0f172a; margin-bottom: 4px; }
  .intro { font-size: 8.6pt; color: #334155; line-height: 1.45; margin-bottom: 10px; text-align: justify; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 11px; margin-bottom: 11px; }
  /* 3D Cards * /
  .card {
    border-radius: 12px;
    background: linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(248,250,252,0.92) 100%);
    border: 1px solid #cbd5e1;
    border-top: 1.5px solid #ffffff;
    box-shadow: 0 8px 20px rgba(10,37,88,0.09), 0 2px 5px rgba(15,23,42,0.05);
    overflow: hidden;
  }
  .card.amber {
    border-color: #fdba74;
    background: linear-gradient(180deg, rgba(255,255,255,0.97) 0%, rgba(255,247,237,0.92) 100%);
    box-shadow: 0 8px 20px rgba(234,88,12,0.09), 0 2px 5px rgba(15,23,42,0.04);
  }
  .card-hdr {
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
    padding: 7px 11px; border-bottom: 1px solid #e2e8f0;
    background: linear-gradient(90deg, rgba(10,37,88,0.08), rgba(255,255,255,0.65));
  }
  .card.amber .card-hdr {
    border-bottom-color: #fed7aa;
    background: linear-gradient(90deg, rgba(254,128,1,0.16), rgba(255,255,255,0.7));
  }
  .card-hdr-left { display: flex; align-items: center; gap: 7px; }
  .icon-dot {
    width: 22px; height: 22px; border-radius: 50%;
    background: radial-gradient(circle at 30% 25%, #3b82f6, #0A2558 75%);
    color: #fff; box-shadow: 0 3px 7px rgba(10,37,88,0.35), inset 0 1px 1px rgba(255,255,255,0.45);
    display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900;
  }
  .card.amber .icon-dot {
    background: radial-gradient(circle at 30% 25%, #fbbf24, #EA580C 75%);
    box-shadow: 0 3px 7px rgba(234,88,12,0.35), inset 0 1px 1px rgba(255,255,255,0.5);
  }
  .card-title { font-size: 8.6pt; font-weight: 900; color: #0A2558; letter-spacing: 0.4px; }
  .card.amber .card-title { color: #9a3412; }
  .card-sub { font-size: 5.8pt; color: #64748b; text-align: right; line-height: 1.15; font-weight: 700; text-transform: uppercase; }
  .rows { padding: 7px 11px; position: relative; }
  .row {
    display: grid; grid-template-columns: 38% 62%; gap: 4px;
    padding: 4px 0; border-bottom: 1px solid rgba(203,213,225,0.45);
    font-size: 8.1pt; line-height: 1.32;
  }
  .row:last-child { border-bottom: none; }
  .lbl { color: #475569; font-weight: 500; }
  .val { color: #0f172a; font-weight: 700; word-break: break-word; }
  .val::before { content: ": "; font-weight: 700; color: #64748b; }
  .val.green { color: #15803d; }
  .val.orange { color: #c2410c; font-weight: 800; }
  .summary-wrap { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; padding: 7px 11px; }
  .summary-rows { flex: 1; }
  .summary-bars { flex-shrink: 0; padding-bottom: 2px; }
  .regards { margin-top: 10px; font-size: 8.2pt; color: #334155; line-height: 1.35; }
  .sig-row {
    margin-top: auto; padding: 10px 6px 8px;
    display: flex; align-items: flex-end; justify-content: space-between;
  }
  .sig-col { width: 175px; text-align: center; }
  .sig-script {
    font-family: 'Dancing Script', cursive; font-size: 16.5pt; font-weight: 700; color: #0A2558;
    min-height: 28px; display: flex; align-items: flex-end; justify-content: center;
  }
  .sig-script img { max-height: 36px; object-fit: contain; }
  .sig-line { border-top: 1.4px solid #0A2558; margin-top: 3px; padding-top: 3px; font-size: 7.8pt; font-weight: 700; color: #334155; }
  .bottom-wave {
    margin: 0 -18px;
    background: linear-gradient(102deg, #ffffff 0%, #fff7ed 54%, #FE8001 54.4%, #0A2558 58%, #06183d 100%);
    padding: 8px 16px; display: flex; align-items: center; justify-content: space-between;
    border-top: 2px solid #FE8001;
  }
  .trust-strip { display: flex; gap: 10px; font-size: 6.5pt; font-weight: 800; color: #0A2558; letter-spacing: 0.3px; }
  .slogan { text-align: right; color: #fff; font-size: 7.4pt; font-weight: 900; letter-spacing: 0.8px; line-height: 1.2; }
  .slogan small { display: block; color: #fed7aa; font-size: 6.2pt; letter-spacing: 1px; }
  @media screen and (max-width: 820px) {
    body { padding: 8px 6px; }
    .sheet { width: 100%; min-height: auto; border-radius: 10px; }
    .rail-left, .rail-right, .corner-sash { display: none; }
    .rail-top, .rail-bottom { letter-spacing: 2px; font-size: 7px; white-space: nowrap; }
    .inner-frame { margin: 6px; padding: 12px 12px 0; outline-offset: -4px; }
    .header { flex-wrap: wrap; gap: 10px; }
    .logo-box { order: 1; width: auto; }
    .photo-wrap { order: 2; width: 72px; margin-bottom: 6px; }
    .photo-box { width: 68px; height: 82px; }
    .seal-badge { width: 48px; height: 48px; font-size: 4.8pt; right: -5px; bottom: -12px; }
    .company-block { order: 3; flex: 1 1 100%; }
    .ribbon-wrap { width: 100%; }
    .grid-2 { grid-template-columns: 1fr; }
    .summary-bars { display: none; }
    .sig-row { gap: 8px; }
    .sig-col { width: 32%; }
    .sig-script { font-size: 13pt; }
    .bottom-wave { margin: 0 -12px; flex-direction: column; padding: 0; background: none; }
    .trust-strip { width: 100%; flex-wrap: wrap; justify-content: center; background: #fff7ed; padding: 8px 10px; }
    .slogan { width: 100%; text-align: center; background: #0A2558; padding: 8px 10px; }
  }
  @media print {
    body { background: #fff; padding: 0; }
    .actions { display: none; }
    .sheet { border: none; box-shadow: none; width: 210mm; height: 297mm; }
  }
</style>
</head>
<body>
  <div class="actions">
    <button class="btn-print" onclick="window.print()">Print / Download PDF</button>
  </div>
  <div class="sheet">
    <div class="sheet-wm"></div>
    <div class="rail-top">${borderRepeatTop}</div>
    <div class="rail-left">${borderRepeatSide}</div>
    <div class="rail-right">${borderRepeatSide}</div>
    <div class="inner-frame">
      <div class="corner-sash"></div>
      <div class="content">
        <div class="header">
          <div class="logo-box">
            ${logoSrc ? `<img src="${logoSrc}" alt="E Shopy Logo" />` : `<div style="font-size:18pt;font-weight:900;color:#FE8001;">E SHOPY</div>`}
          </div>
          <div class="company-block">
            <div class="company-name">E SHOPY</div>
            <div class="company-sub">(VENDORS &amp; COMMERCE NETWORK)</div>
            <div class="company-cin">(CIN: U64990KA2025PTC212899)</div>
            <div class="company-addr">
              Branch Office: Shop No. G6, Asha Chandra Trade Centre, Opp. Court Road, Udupi, Karnataka - 576101<br/>
              Tel: +91 9004478100 &nbsp;|&nbsp; Email: support@eshopy.com
            </div>
          </div>
          <div class="photo-wrap">
            <div class="photo-box">
              ${photoSrc ? `<img src="${photoSrc}" alt="Vendor Photo" />` : `VENDOR<br/>PHOTO`}
            </div>
            <div class="seal-badge">
              <span>TRUST</span><span>GROWTH</span><span>COMMERCE</span>
            </div>
          </div>
        </div>

        <div class="ribbon-wrap">
          <div class="ribbon-banner">FD BOND</div>
        </div>
        <div class="tagline-row">
          <span class="line"></span>
          <span>EMPOWERING YOUR COMMERCE</span>
          <span class="line"></span>
        </div>

        <div class="salute">Dear Mr./Ms. ${escapeHtml(vm.vendorName)},</div>
        <p class="intro">
          With reference to your vendor registration and package activation dated <strong>${escapeHtml(vm.activationDate)}</strong>,
          <strong>E Shopy</strong> is pleased to issue this official FD Bond confirming your active business package
          and 400-day daily incentive schedule as detailed below. All package benefits shall be governed by E Shopy vendor
          partnership terms and policies.
        </p>

        <div class="grid-2">
          <div class="card">
            <div class="card-hdr">
              <div class="card-hdr-left">
                <span class="icon-dot">V</span>
                <span class="card-title">VENDOR HOLDER DETAILS</span>
              </div>
              <div class="card-sub">Verified Partner<br/>E-Shopy Network</div>
            </div>
            <div class="rows">
              <div class="row"><span class="lbl">Vendor Code / ID</span><span class="val">${escapeHtml(vm.vendorCode)} / ${escapeHtml(vm.vendorId)}</span></div>
              <div class="row"><span class="lbl">Vendor Name</span><span class="val">${escapeHtml(vm.vendorName)}</span></div>
              <div class="row"><span class="lbl">Date of Birth</span><span class="val">${escapeHtml(vm.dob)}</span></div>
              <div class="row"><span class="lbl">Father / Spouse</span><span class="val">${escapeHtml(vm.fatherOrSpouse)}</span></div>
              <div class="row"><span class="lbl">Address</span><span class="val">${escapeHtml(vm.address)}</span></div>
            </div>
          </div>

          <div class="card amber">
            <div class="card-hdr">
              <div class="card-hdr-left">
                <span class="icon-dot">P</span>
                <span class="card-title">PACKAGE DETAILS</span>
              </div>
              <div class="card-sub">Daily Incentives<br/>Brighter Future</div>
            </div>
            <div class="rows">
              <div class="row"><span class="lbl">Certificate No.</span><span class="val">${escapeHtml(vm.certificateNo)}</span></div>
              <div class="row"><span class="lbl">Activation Date</span><span class="val">${escapeHtml(vm.activationDate)}</span></div>
              <div class="row"><span class="lbl">Package Plan / Term</span><span class="val">${escapeHtml(vm.packagePlan)}</span></div>
              <div class="row"><span class="lbl">Package Amount</span><span class="val orange">â‚¹ ${formatINR(vm.totalPackageValue)}</span></div>
              <div class="row"><span class="lbl">Daily Incentive</span><span class="val">${escapeHtml(vm.dailyRateText)}</span></div>
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="card amber">
            <div class="card-hdr">
              <div class="card-hdr-left">
                <span class="icon-dot">K</span>
                <span class="card-title">KYC &amp; BANK DETAILS</span>
              </div>
              <div class="card-sub">Your Identification<br/>Our Assurance</div>
            </div>
            <div class="rows">
              <div class="row"><span class="lbl">Aadhaar No.</span><span class="val">${escapeHtml(vm.aadhaarNo)}</span></div>
              <div class="row"><span class="lbl">PAN No.</span><span class="val">${escapeHtml(vm.panNo)}</span></div>
              <div class="row"><span class="lbl">Bank / Account</span><span class="val">${escapeHtml(vm.bankSummary)}</span></div>
              <div class="row"><span class="lbl">KYC Status</span><span class="val ${vm.kycStatus === 'APPROVED' ? 'green' : ''}">${escapeHtml(vm.kycStatus)}</span></div>
            </div>
          </div>

          <div class="card">
            <div class="card-hdr">
              <div class="card-hdr-left">
                <span class="icon-dot">S</span>
                <span class="card-title">SPONSOR &amp; NOMINEE</span>
              </div>
              <div class="card-sub">Network Hierarchy<br/>&amp; Security</div>
            </div>
            <div class="rows">
              <div class="row"><span class="lbl">Direct Sponsor</span><span class="val">${escapeHtml(vm.sponsorText)}</span></div>
              <div class="row"><span class="lbl">Nominee Name</span><span class="val">${escapeHtml(vm.nomineeName)}</span></div>
              <div class="row"><span class="lbl">Relation</span><span class="val">${escapeHtml(vm.nomineeRelation)}</span></div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-hdr">
            <div class="card-hdr-left">
              <span class="icon-dot">â‚¹</span>
              <span class="card-title">PACKAGE BENEFIT &amp; MATURITY SUMMARY</span>
            </div>
            <div class="card-sub">400-Day Return<br/>Prosperity Together</div>
          </div>
          <div class="summary-wrap">
            <div class="summary-rows">
              <div class="row"><span class="lbl">Package Amount</span><span class="val orange">â‚¹ ${formatINR(vm.totalPackageValue)}</span></div>
              <div class="row"><span class="lbl">Total ROI (${vm.targetDays || 400} Days)</span><span class="val green">â‚¹ ${formatINR(vm.totalRoiAfterTerm)}</span></div>
              <div class="row"><span class="lbl">Completion Date</span><span class="val">${escapeHtml(vm.completionDate)}</span></div>
              <div class="row"><span class="lbl">Amount in Words</span><span class="val">${escapeHtml(vm.totalRoiWords)}</span></div>
              <div class="row"><span class="lbl">Branch Code / Branch</span><span class="val">${escapeHtml(vm.branchCode)} â€¢ ${escapeHtml(vm.branchName)}</span></div>
            </div>
            <div class="summary-bars">${bars}</div>
          </div>
        </div>

        <div class="regards">
          Regards,<br/>
          <strong>E Shopy Commerce &amp; Vendor Network</strong>
        </div>

        <div class="sig-row">
          <div class="sig-col">
            <div class="sig-script">
              ${sigSrc ? `<img src="${sigSrc}" alt="Signature" />` : escapeHtml(vm.vendorName)}
            </div>
            <div class="sig-line">Vendor Holder Signature</div>
          </div>
          <div>${stamp}</div>
          <div class="sig-col">
            <div class="sig-script">Authorised</div>
            <div class="sig-line">Authorized Signatory</div>
          </div>
        </div>
      </div>

      <div class="bottom-wave">
        <div class="trust-strip">
          <span>âœ” VERIFIED PARTNERS</span>
          <span>â— STRONGER NETWORK</span>
          <span>â–² SUSTAINABLE GROWTH</span>
          <span>â˜… EMPOWERING COMMERCE</span>
        </div>
        <div class="slogan">
          <small>PARTNER TODAY</small>
          PROSPERITY TOMORROW
        </div>
      </div>
    </div>
    <div class="rail-bottom">${borderRepeatTop}</div>
  </div>
</body>
</html>`;
};

export const openVendorBondPrintWindow = async (
  vendor: any,
  _incomeTotals?: Record<IncomeCategoryKey, number>
): Promise<void> => {
  const vm = buildVendorBondViewModel(vendor);
  const originLogo = `${window.location.origin}/e-shopy.svg`;
  const [logoSrc, photoSrc, sigSrc] = await Promise.all([
    toDataUrlSafe(originLogo),
    vm.profilePhoto ? toDataUrlSafe(vm.profilePhoto) : Promise.resolve(''),
    vm.memberSignature ? toDataUrlSafe(vm.memberSignature) : Promise.resolve(''),
  ]);
  const html = generateVendorBondHtml(vm, logoSrc, photoSrc, sigSrc);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (win) win.focus();
  setTimeout(() => URL.revokeObjectURL(url), 120_000);
};

// â”€â”€â”€ Interactive Live 3D Certificate Preview Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
interface VendorBondCertificateProps {
  vendor: any;
  incomeTotals?: Record<IncomeCategoryKey, number>;
}

const BondCardHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
  subLine1: string;
  subLine2: string;
  amber?: boolean;
}> = ({ icon, title, subLine1, subLine2, amber }) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 1,
      px: 1.6,
      py: 1,
      borderBottom: amber ? '1px solid #fed7aa' : '1px solid #e2e8f0',
      background: amber
        ? 'linear-gradient(90deg, rgba(254,128,1,0.16) 0%, rgba(255,255,255,0.72) 100%)'
        : 'linear-gradient(90deg, rgba(10,37,88,0.08) 0%, rgba(255,255,255,0.72) 100%)',
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
      <Box
        sx={{
          width: 26,
          height: 26,
          borderRadius: '50%',
          background: amber
            ? 'radial-gradient(circle at 30% 25%, #fbbf24 0%, #EA580C 80%)'
            : 'radial-gradient(circle at 30% 25%, #3b82f6 0%, #0A2558 80%)',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: amber
            ? '0 4px 10px rgba(234,88,12,0.35), inset 0 1px 1px rgba(255,255,255,0.5)'
            : '0 4px 10px rgba(10,37,88,0.35), inset 0 1px 1px rgba(255,255,255,0.45)',
        }}
      >
        {icon}
      </Box>
      <Typography
        sx={{
          fontSize: { xs: '0.78rem', sm: '0.86rem' },
          fontWeight: 900,
          color: amber ? '#9a3412' : '#0A2558',
          letterSpacing: '0.03em',
          textTransform: 'uppercase',
        }}
      >
        {title}
      </Typography>
    </Box>
    <Typography
      sx={{
        fontSize: '0.58rem',
        color: '#64748b',
        fontWeight: 700,
        textTransform: 'uppercase',
        textAlign: 'right',
        lineHeight: 1.2,
        display: { xs: 'none', sm: 'block' },
      }}
    >
      {subLine1}
      <br />
      {subLine2}
    </Typography>
  </Box>
);

const BondDataRow: React.FC<{ label: string; value: React.ReactNode; tone?: 'default' | 'green' | 'orange' }> = ({
  label,
  value,
  tone = 'default',
}) => {
  const valColor = tone === 'green' ? '#15803d' : tone === 'orange' ? '#c2410c' : '#0f172a';
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '42% 58%', sm: '39% 61%' },
        gap: 0.5,
        py: 0.6,
        borderBottom: '1px solid rgba(203,213,225,0.45)',
        '&:last-of-type': { borderBottom: 'none' },
      }}
    >
      <Typography sx={{ fontSize: { xs: '0.74rem', sm: '0.8rem' }, color: '#475569', fontWeight: 500 }}>
        {label}
      </Typography>
      <Typography
        sx={{
          fontSize: { xs: '0.74rem', sm: '0.8rem' },
          color: valColor,
          fontWeight: tone === 'default' ? 700 : 800,
          wordBreak: 'break-word',
        }}
      >
        : {value}
      </Typography>
    </Box>
  );
};

const card3DSurface = (amber = false) => ({
  borderRadius: '14px',
  border: amber ? '1px solid #fdba74' : '1px solid #cbd5e1',
  borderTop: '1.5px solid #ffffff',
  background: amber
    ? 'linear-gradient(180deg, rgba(255,255,255,0.97) 0%, rgba(255,247,237,0.92) 100%)'
    : 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(248,250,252,0.92) 100%)',
  boxShadow: amber
    ? '0 10px 24px -6px rgba(234,88,12,0.12), 0 3px 8px rgba(15,23,42,0.04)'
    : '0 10px 24px -6px rgba(10,37,88,0.12), 0 3px 8px rgba(15,23,42,0.04)',
  overflow: 'hidden',
  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: amber
      ? '0 14px 28px -6px rgba(234,88,12,0.18), 0 4px 10px rgba(15,23,42,0.06)'
      : '0 14px 28px -6px rgba(10,37,88,0.18), 0 4px 10px rgba(15,23,42,0.06)',
  },
});

const VendorBondCertificate: React.FC<VendorBondCertificateProps> = ({ vendor }) => {
  const vm = React.useMemo(() => buildVendorBondViewModel(vendor), [vendor]);
  const stampHtml = React.useMemo(() => buildEshopyStampSvg(108), []);
  const barsHtml = React.useMemo(() => buildGrowthBarsSvg(), []);

  return (
    <Box>
      {/* Top Toolbar * /}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 1.2,
          mb: 1.5,
        }}
      >
        <Box sx={{ pr: 5 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#0A2558', fontSize: { xs: '1.05rem', sm: '1.25rem' } }}>
            E Shopy FD Bond
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', display: 'block' }}>
            3D Bond Preview for <strong>{vm.vendorName}</strong> ({vm.vendorCode}) â€¢ 400-Day ROI Certificate
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<PrintIcon />}
          onClick={() => openVendorBondPrintWindow(vendor)}
          sx={{
            background: 'linear-gradient(135deg, #FE8001 0%, #EA580C 100%)',
            color: '#ffffff',
            fontWeight: 800,
            textTransform: 'none',
            borderRadius: '10px',
            px: 2.2,
            py: 0.85,
            width: { xs: '100%', sm: 'auto' },
            boxShadow: '0 6px 16px rgba(254, 128, 1, 0.32), inset 0 1px 0 rgba(255,255,255,0.35)',
            '&:hover': { background: 'linear-gradient(135deg, #EA580C 0%, #C2410C 100%)' },
          }}
        >
          Print / Download Bond PDF
        </Button>
      </Box>

      {/* Outer 3D Certificate Container with Full-Page Light-Gray FD BOND Text * /}
      <Paper
        elevation={0}
        sx={{
          position: 'relative',
          borderRadius: { xs: '12px', sm: '16px' },
          overflow: 'hidden',
          border: '1px solid #cbd5e1',
          boxShadow: '0 24px 55px -12px rgba(10,37,88,0.22), 0 10px 24px -8px rgba(254,128,1,0.14)',
          bgcolor: '#f8fafc',
        }}
      >
        {/* Top Light-Gray Security Perimeter Text * /}
        <Box
          sx={{
            height: 22,
            background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)',
            color: '#94a3b8',
            fontSize: { xs: '0.52rem', sm: '0.62rem' },
            fontWeight: 900,
            letterSpacing: { xs: '0.18em', sm: '0.32em' },
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-around',
            borderBottom: '1px solid #cbd5e1',
            overflow: 'hidden',
            px: 1.5,
          }}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Box key={i} component="span" sx={{ display: i >= 4 ? { xs: 'none', sm: 'inline' } : 'inline' }}>
              FD BOND
            </Box>
          ))}
        </Box>

        {/* Left & Right Light-Gray Security Perimeter Text (Desktop/Tablet) * /}
        {(['left', 'right'] as const).map((side) => (
          <Box
            key={side}
            sx={{
              display: { xs: 'none', sm: 'flex' },
              position: 'absolute',
              top: 22,
              bottom: 22,
              [side]: 0,
              width: 22,
              background: 'linear-gradient(90deg, #f8fafc 0%, #e2e8f0 100%)',
              borderRight: side === 'left' ? '1px solid #cbd5e1' : 'none',
              borderLeft: side === 'right' ? '1px solid #cbd5e1' : 'none',
              writingMode: 'vertical-rl',
              textOrientation: 'mixed',
              color: '#94a3b8',
              fontSize: '0.58rem',
              fontWeight: 900,
              letterSpacing: '0.35em',
              whiteSpace: 'nowrap',
              alignItems: 'center',
              justifyContent: 'space-around',
              overflow: 'hidden',
              zIndex: 2,
            }}
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i}>FD BOND</span>
            ))}
          </Box>
        ))}

        {/* Inner 3D Beveled Frame * /}
        <Box
          sx={{
            position: 'relative',
            my: { xs: 0.75, sm: 1.5 },
            mx: { xs: 0.75, sm: 3.5 },
            p: { xs: 1.25, sm: 2.8, md: 3.2 },
            borderRadius: { xs: '10px', sm: '14px' },
            border: '2px solid #FE8001',
            outline: '1.5px solid #0A2558',
            outlineOffset: { xs: '-4px', sm: '-6px' },
            background:
              'radial-gradient(circle at 12% 16%, rgba(254,128,1,0.09), transparent 42%), radial-gradient(circle at 88% 22%, rgba(10,37,88,0.07), transparent 44%), radial-gradient(circle at 50% 88%, rgba(254,128,1,0.08), transparent 48%), linear-gradient(155deg, rgba(255,255,255,0.97) 0%, rgba(255,250,244,0.95) 100%)',
            boxShadow: 'inset 0 2px 14px rgba(255,255,255,0.95), 0 14px 32px rgba(10,37,88,0.12)',
            overflow: 'hidden',
          }}
        >
          {/* Repeating Full-Page Light-Gray "FD BOND" Watermark * /}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              backgroundImage: ESHOPY_WATERMARK_SVG_URI,
              backgroundRepeat: 'repeat',
              zIndex: 4,
            }}
          />

          {/* Top-right 3D Diagonal Sash (Tablet/Desktop) * /}
          <Box
            sx={{
              display: { xs: 'none', sm: 'block' },
              position: 'absolute',
              top: 0,
              right: 0,
              width: 170,
              height: 155,
              pointerEvents: 'none',
              overflow: 'hidden',
              zIndex: 0,
              '&::before': {
                content: '""',
                position: 'absolute',
                top: -46,
                right: -46,
                width: 205,
                height: 98,
                background: 'linear-gradient(135deg, #0A2558 52%, #FE8001 52%, #EA580C 100%)',
                transform: 'rotate(35deg)',
                boxShadow: '0 6px 14px rgba(0,0,0,0.22)',
              },
            }}
          />

          {/* Foreground Content * /}
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            {/* Header Row: side-by-side Logo + Photo on top row on mobile, centered company info below * /}
            <Box
              sx={{
                display: 'flex',
                flexWrap: { xs: 'wrap', sm: 'nowrap' },
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: { xs: 1.2, sm: 2 },
              }}
            >
              <Box
                sx={{
                  order: { xs: 1, sm: 1 },
                  width: { xs: 'auto', sm: 132 },
                  p: { xs: 0.7, sm: 1 },
                  borderRadius: '10px',
                  bgcolor: 'rgba(255,255,255,0.92)',
                  border: '1px solid #fed7aa',
                  boxShadow: '0 6px 16px rgba(10,37,88,0.08), inset 0 1px 0 #fff',
                  display: 'flex',
                  justifyContent: 'center',
                }}
              >
                <img
                  src="/e-shopy.svg"
                  alt="E Shopy Logo"
                  style={{ maxWidth: 108, maxHeight: 42, objectFit: 'contain' }}
                />
              </Box>

              <Box sx={{ order: { xs: 3, sm: 2 }, flex: { xs: '1 1 100%', sm: 1 }, textAlign: 'center', px: { sm: 1 } }}>
                <Typography
                  sx={{
                    fontSize: { xs: '1.15rem', sm: '1.55rem' },
                    fontWeight: 900,
                    color: '#0A2558',
                    letterSpacing: '0.04em',
                    textShadow: '0 1px 0 rgba(255,255,255,0.9)',
                  }}
                >
                  E SHOPY
                </Typography>
                <Typography sx={{ fontSize: { xs: '0.68rem', sm: '0.78rem' }, fontWeight: 800, color: '#EA580C', letterSpacing: '0.06em' }}>
                  (VENDORS &amp; COMMERCE NETWORK)
                </Typography>
                <Typography sx={{ fontSize: { xs: '0.62rem', sm: '0.68rem' }, color: '#475569', mt: 0.2, fontWeight: 600 }}>
                  (CIN: U64990KA2025PTC212899)
                </Typography>
                <Typography sx={{ fontSize: { xs: '0.65rem', sm: '0.72rem' }, color: '#334155', mt: 0.4, lineHeight: 1.35 }}>
                  Branch Office: Shop No. G6, Asha Chandra Trade Centre, Opp. Court Road, Udupi, Karnataka - 576101
                  <br />
                  Tel: +91 9004478100 &nbsp;|&nbsp; Email: support@eshopy.com
                </Typography>
              </Box>

              {/* 3D Portrait Photo + Conic Metallic Seal * /}
              <Box sx={{ order: { xs: 2, sm: 3 }, position: 'relative', width: { xs: 72, sm: 92 }, flexShrink: 0, mr: { xs: 0.8, sm: 0 }, mb: { xs: 1, sm: 0 } }}>
                <Box
                  sx={{
                    width: { xs: 66, sm: 86 },
                    height: { xs: 80, sm: 104 },
                    borderRadius: '10px',
                    border: '2.5px solid #FE8001',
                    outline: '2px solid #ffffff',
                    bgcolor: '#ffffff',
                    boxShadow: '0 10px 22px rgba(10,37,88,0.22), 0 4px 10px rgba(0,0,0,0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {vm.profilePhoto ? (
                    <img
                      src={vm.profilePhoto}
                      alt={vm.vendorName}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Typography sx={{ fontSize: { xs: '0.58rem', sm: '0.68rem' }, fontWeight: 800, color: '#94a3b8', textAlign: 'center' }}>
                      VENDOR
                      <br />
                      PHOTO
                    </Typography>
                  )}
                </Box>
                <Box
                  sx={{
                    position: 'absolute',
                    right: { xs: -6, sm: -8 },
                    bottom: { xs: -12, sm: -18 },
                    width: { xs: 48, sm: 62 },
                    height: { xs: 48, sm: 62 },
                    borderRadius: '50%',
                    background: 'conic-gradient(from 140deg, #fbbf24, #fff7ed, #FE8001, #fde68a, #ea580c, #fbbf24)',
                    border: '2px solid #9a3412',
                    boxShadow: '0 6px 14px rgba(0,0,0,0.28), inset 0 2px 4px rgba(255,255,255,0.85)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#0A2558',
                    fontSize: { xs: '0.35rem', sm: '0.47rem' },
                    fontWeight: 900,
                    lineHeight: 1.15,
                    textAlign: 'center',
                  }}
                >
                  <span>TRUST</span>
                  <span>GROWTH</span>
                  <span>COMMERCE</span>
                </Box>
              </Box>
            </Box>

            {/* 3D Title Ribbon * /}
            <Box sx={{ maxWidth: 580, mx: 'auto', mt: 2.5, mb: 0.9 }}>
              <Box
                sx={{
                  background: 'linear-gradient(180deg, #1b428e 0%, #0A2558 55%, #06183d 100%)',
                  color: '#ffffff',
                  textAlign: 'center',
                  py: 1,
                  px: 3,
                  borderRadius: '8px',
                  fontWeight: 900,
                  fontSize: { xs: '0.94rem', sm: '1.18rem' },
                  letterSpacing: '0.14em',
                  borderTop: '2px solid #fbbf24',
                  borderBottom: '2px solid #FE8001',
                  boxShadow: '0 10px 24px rgba(10,37,88,0.28), inset 0 1px 0 rgba(255,255,255,0.35)',
                  textShadow: '0 2px 4px rgba(0,0,0,0.45)',
                }}
              >
                FD BOND
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5, mb: 2 }}>
              <Box sx={{ flex: 1, maxWidth: 120, height: '1.5px', background: 'linear-gradient(90deg, transparent, #FE8001, transparent)' }} />
              <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color: '#EA580C', letterSpacing: '0.2em', textAlign: 'center' }}>
                EMPOWERING YOUR COMMERCE
              </Typography>
              <Box sx={{ flex: 1, maxWidth: 120, height: '1.5px', background: 'linear-gradient(90deg, transparent, #FE8001, transparent)' }} />
            </Box>

            {/* Salutation & Copy * /}
            <Typography sx={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', mb: 0.6 }}>
              Dear Mr./Ms. {vm.vendorName},
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.55, mb: 2, textAlign: 'justify' }}>
              With reference to your vendor registration and package activation dated <strong>{vm.activationDate}</strong>,{' '}
              <strong>E Shopy</strong> is pleased to issue this official FD Bond confirming your active business package
              and {vm.targetDays || 400}-day daily incentive schedule as detailed below. All package benefits shall be governed by
              E Shopy vendor partnership terms and policies.
            </Typography>

            {/* Cards Grid Row 1 * /}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 1.6,
                mb: 1.6,
              }}
            >
              <Box sx={card3DSurface(false)}>
                <BondCardHeader
                  icon={<PersonIcon sx={{ fontSize: 15 }} />}
                  title="Vendor Holder Details"
                  subLine1="Verified Partner"
                  subLine2="E-Shopy Network"
                />
                <Box sx={{ p: 1.4 }}>
                  <BondDataRow label="Vendor Code / ID" value={`${vm.vendorCode} / ${vm.vendorId}`} />
                  <BondDataRow label="Vendor Name" value={vm.vendorName} />
                  <BondDataRow label="Date of Birth" value={vm.dob} />
                  <BondDataRow label="Father / Spouse" value={vm.fatherOrSpouse} />
                  <BondDataRow label="Address" value={vm.address} />
                </Box>
              </Box>

              <Box sx={card3DSurface(true)}>
                <BondCardHeader
                  amber
                  icon={<StorefrontIcon sx={{ fontSize: 15 }} />}
                  title="Package Details"
                  subLine1="Daily Incentives"
                  subLine2="Brighter Future"
                />
                <Box sx={{ p: 1.4 }}>
                  <BondDataRow label="Certificate No." value={vm.certificateNo} />
                  <BondDataRow label="Activation Date" value={vm.activationDate} />
                  <BondDataRow label="Package Plan / Term" value={vm.packagePlan} />
                  <BondDataRow label="Package Amount" value={`â‚¹ ${formatINR(vm.totalPackageValue)}`} tone="orange" />
                  <BondDataRow label="Daily Incentive" value={vm.dailyRateText} />
                </Box>
              </Box>
            </Box>

            {/* Cards Grid Row 2 * /}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                gap: 1.6,
                mb: 1.6,
              }}
            >
              <Box sx={card3DSurface(true)}>
                <BondCardHeader
                  amber
                  icon={<VerifiedUserIcon sx={{ fontSize: 15 }} />}
                  title="KYC & Bank Details"
                  subLine1="Your Identification"
                  subLine2="Our Assurance"
                />
                <Box sx={{ p: 1.4 }}>
                  <BondDataRow label="Aadhaar No." value={vm.aadhaarNo} />
                  <BondDataRow label="PAN No." value={vm.panNo} />
                  <BondDataRow label="Bank / Account" value={vm.bankSummary} />
                  <BondDataRow
                    label="KYC Status"
                    value={vm.kycStatus}
                    tone={vm.kycStatus === 'APPROVED' ? 'green' : 'default'}
                  />
                </Box>
              </Box>

              <Box sx={card3DSurface(false)}>
                <BondCardHeader
                  icon={<AccountTreeIcon sx={{ fontSize: 15 }} />}
                  title="Sponsor & Nominee"
                  subLine1="Network Hierarchy"
                  subLine2="& Security"
                />
                <Box sx={{ p: 1.4 }}>
                  <BondDataRow label="Direct Sponsor" value={vm.sponsorText} />
                  <BondDataRow label="Nominee Name" value={vm.nomineeName} />
                  <BondDataRow label="Relation" value={vm.nomineeRelation} />
                </Box>
              </Box>
            </Box>

            {/* Simplified Package Benefit & 400-Day ROI Maturity Summary Card * /}
            <Box sx={card3DSurface(false)}>
              <BondCardHeader
                icon={<CalendarMonthIcon sx={{ fontSize: 15 }} />}
                title="Package Benefit & Maturity Summary"
                subLine1="400-Day Return"
                subLine2="Prosperity Together"
              />
              <Box
                sx={{
                  p: 1.4,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: 2,
                }}
              >
                <Box sx={{ flex: 1 }}>
                  <BondDataRow label="Package Amount" value={`â‚¹ ${formatINR(vm.totalPackageValue)}`} tone="orange" />
                  <BondDataRow label={`Total ROI (${vm.targetDays || 400} Days)`} value={`â‚¹ ${formatINR(vm.totalRoiAfterTerm)}`} tone="green" />
                  <BondDataRow label="Completion Date" value={vm.completionDate} />
                  <BondDataRow label="Amount in Words" value={vm.totalRoiWords} />
                  <BondDataRow label="Branch Code / Branch" value={`${vm.branchCode} â€¢ ${vm.branchName}`} />
                </Box>
                <Box
                  sx={{ display: { xs: 'none', sm: 'block' }, flexShrink: 0 }}
                  dangerouslySetInnerHTML={{ __html: barsHtml }}
                />
              </Box>
            </Box>

            {/* Regards + Signatures + Official Stamp * /}
            <Typography sx={{ fontSize: '0.8rem', color: '#334155', mt: 1.8 }}>
              Regards,
              <br />
              <strong>E Shopy Commerce &amp; Vendor Network</strong>
            </Typography>

            <Box
              sx={{
                mt: 1.5,
                pt: 1,
                display: 'grid',
                gridTemplateColumns: { xs: '1fr auto 1fr', sm: '185px auto 185px' },
                alignItems: 'end',
                gap: { xs: 1, sm: 2 },
              }}
            >
              <Box sx={{ textAlign: 'center', minWidth: 0 }}>
                <Box sx={{ minHeight: { xs: 28, sm: 34 }, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                  {vm.memberSignature ? (
                    <img src={vm.memberSignature} alt="Vendor Signature" style={{ maxHeight: 34, objectFit: 'contain' }} />
                  ) : (
                    <Typography
                      noWrap
                      sx={{
                        fontFamily: '"Brush Script MT", "Segoe Script", cursive',
                        fontSize: { xs: '1rem', sm: '1.38rem' },
                        fontWeight: 700,
                        color: '#0A2558',
                      }}
                    >
                      {vm.vendorName}
                    </Typography>
                  )}
                </Box>
                <Typography sx={{ borderTop: '1.5px solid #0A2558', pt: 0.4, mt: 0.4, fontSize: { xs: '0.62rem', sm: '0.76rem' }, fontWeight: 700, color: '#334155' }}>
                  Vendor Signature
                </Typography>
              </Box>

              <Box
                sx={{
                  mx: 'auto',
                  display: 'flex',
                  justifyContent: 'center',
                  '& svg': { width: { xs: 72, sm: 108 }, height: { xs: 72, sm: 108 } },
                }}
                dangerouslySetInnerHTML={{ __html: stampHtml }}
              />

              <Box sx={{ textAlign: 'center', minWidth: 0 }}>
                <Typography
                  sx={{
                    fontFamily: '"Brush Script MT", "Segoe Script", cursive',
                    fontSize: { xs: '1rem', sm: '1.38rem' },
                    fontWeight: 700,
                    color: '#0A2558',
                    minHeight: { xs: 28, sm: 34 },
                  }}
                >
                  Authorised
                </Typography>
                <Typography sx={{ borderTop: '1.5px solid #0A2558', pt: 0.4, mt: 0.4, fontSize: { xs: '0.62rem', sm: '0.76rem' }, fontWeight: 700, color: '#334155' }}>
                  Authorized Signatory
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Bottom Diagonal 3D Footer Wave * /}
          <Box
            sx={{
              mt: 2,
              mx: { xs: -1.25, sm: -2.8, md: -3.2 },
              mb: { xs: -1.25, sm: -2.8, md: -3.2 },
              borderTop: '2px solid #FE8001',
              background: {
                xs: 'none',
                md: 'linear-gradient(102deg, #ffffff 0%, #fff7ed 54%, #FE8001 54.4%, #0A2558 58%, #06183d 100%)',
              },
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              alignItems: { xs: 'stretch', md: 'center' },
              justifyContent: 'space-between',
            }}
          >
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: { xs: 'center', md: 'flex-start' },
                gap: { xs: 1, sm: 1.5 },
                color: '#0A2558',
                px: { xs: 1.2, md: 2.5 },
                py: { xs: 0.9, md: 1.1 },
                bgcolor: { xs: '#fff7ed', md: 'transparent' },
              }}
            >
              {[
                { icon: <CheckCircleOutlineIcon sx={{ fontSize: 13, color: '#EA580C' }} />, text: 'VERIFIED PARTNERS' },
                { icon: <GroupsIcon sx={{ fontSize: 13, color: '#EA580C' }} />, text: 'STRONGER NETWORK' },
                { icon: <TrendingUpIcon sx={{ fontSize: 13, color: '#EA580C' }} />, text: 'SUSTAINABLE GROWTH' },
                { icon: <FavoriteBorderIcon sx={{ fontSize: 13, color: '#EA580C' }} />, text: 'EMPOWERING COMMERCE' },
              ].map((b) => (
                <Box key={b.text} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4 }}>
                  {b.icon}
                  <Typography sx={{ fontSize: { xs: '0.58rem', sm: '0.62rem' }, fontWeight: 800 }}>{b.text}</Typography>
                </Box>
              ))}
            </Box>
            <Box
              sx={{
                textAlign: { xs: 'center', md: 'right' },
                bgcolor: { xs: '#0A2558', md: 'transparent' },
                px: { xs: 1.5, md: 2.5 },
                py: { xs: 0.85, md: 1.1 },
              }}
            >
              <Typography sx={{ fontSize: '0.58rem', fontWeight: 800, color: '#fed7aa', letterSpacing: '0.08em' }}>
                PARTNER TODAY
              </Typography>
              <Typography sx={{ fontSize: '0.75rem', fontWeight: 900, color: '#ffffff', letterSpacing: '0.05em' }}>
                PROSPERITY TOMORROW
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Bottom Light-Gray Security Perimeter Text * /}
        <Box
          sx={{
            height: 22,
            background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)',
            color: '#94a3b8',
            fontSize: { xs: '0.52rem', sm: '0.62rem' },
            fontWeight: 900,
            letterSpacing: { xs: '0.18em', sm: '0.32em' },
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-around',
            borderTop: '1px solid #cbd5e1',
            overflow: 'hidden',
            px: 1.5,
          }}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Box key={i} component="span" sx={{ display: i >= 4 ? { xs: 'none', sm: 'inline' } : 'inline' }}>
              FD BOND
            </Box>
          ))}
        </Box>
      </Paper>
    </Box>
  );
};

export default VendorBondCertificate;

*/
