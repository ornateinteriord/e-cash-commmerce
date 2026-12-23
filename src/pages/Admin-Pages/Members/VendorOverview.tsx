import React, { useState, useMemo, useEffect, useRef, KeyboardEvent } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  TextField,
  InputAdornment,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Avatar,
  Paper,
  Button,
  LinearProgress,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import PaymentsIcon from '@mui/icons-material/Payments';
import GroupIcon from '@mui/icons-material/Group';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import DataTable, { TableColumn } from 'react-data-table-component';
import VendorBondPackagesDialog from '../../../components/Bond/VendorBondPackagesDialog';
import AdminDirectAddOnDialog from '../Packages/AdminDirectAddOnDialog';
import {
  useGetAllMembersDetails,
  useGetAllTransactionDetails,
  useGetLevelRoiSchedules,
  useGetVendorUplines,
} from '../../../api/Admin';
import { useGetMemberAddOns } from '../../../api/Packages';
import {
  DASHBOARD_CUTSOM_STYLE,
  extractTransactionAmount,
  formatVendorDescription,
} from '../../../utils/DataTableColumnsProvider';
import { getFormattedDate } from '../../../utils/common';
import TokenCoin from '../../../components/common/TokenCoin';
import { MuiDatePicker, parseAnyDate } from '../../../components/common/DateFilterComponent';

export type IncomeCategoryKey =
  | 'overall'
  | 'daily_incentive'
  | 'vendor_level_benefits'
  | 'referral_benefits'
  | 'vendor_benefits';

const INCOME_CATEGORY_OPTIONS: { value: IncomeCategoryKey; label: string }[] = [
  { value: 'overall', label: 'Overall Income (Aggregate)' },
  { value: 'daily_incentive', label: 'Daily Incentive' },
  { value: 'vendor_level_benefits', label: 'Vendor Level Benefits' },
  { value: 'referral_benefits', label: 'Referral Benefits' },
  { value: 'vendor_benefits', label: 'Vendor Benefits (Level Income)' },
];

const CATEGORY_BADGE_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  daily_incentive: { label: 'Daily Incentive', bg: '#e0f2fe', color: '#0369a1' },
  vendor_level_benefits: { label: 'Vendor Level Benefits', bg: '#fef3c7', color: '#b45309' },
  referral_benefits: { label: 'Referral Benefits', bg: '#dcfce7', color: '#15803d' },
  vendor_benefits: { label: 'Vendor Benefits', bg: '#ede9fe', color: '#6d28d9' },
};

const classifyIncomeTransaction = (tx: any): IncomeCategoryKey | null => {
  if (!tx || typeof tx !== 'object') return null;
  const txType = String(tx.transaction_type || tx.transactionType || tx.type || '').toLowerCase();
  const benefitType = String(tx.benefit_type || '').toLowerCase();
  const desc = String(tx.description || '').toLowerCase();

  // Skip debits/withdrawals
  if (
    txType.includes('withdrawal') ||
    txType.includes('debit') ||
    txType.includes('purchase') ||
    txType.includes('transfer')
  ) {
    return null;
  }

  // 1. Vendor Level Benefits (100-Day Level Daily ROI)
  if (
    txType === 'level daily roi' ||
    txType.includes('vendor level benefit') ||
    desc.includes('level daily roi') ||
    desc.includes('vendor level benefit') ||
    benefitType === 'level roi' ||
    benefitType === 'vendor level benefits'
  ) {
    return 'vendor_level_benefits';
  }

  // 2. Daily Incentive (Self Daily ROI)
  if (
    txType.includes('daily incentive') ||
    benefitType.includes('daily incentive') ||
    desc.includes('daily incentive')
  ) {
    return 'daily_incentive';
  }

  // 3. Direct Referral Benefits
  if (
    txType.includes('referral') ||
    benefitType.includes('direct') ||
    benefitType.includes('referral') ||
    desc.includes('referral')
  ) {
    return 'referral_benefits';
  }

  // 4. Vendor Benefits (One-time Level Income L2-L10)
  if (
    txType.includes('level bonus') ||
    txType.includes('level income') ||
    txType.includes('product level') ||
    txType.includes('vendor benefits') ||
    benefitType.includes('indirect') ||
    benefitType.includes('level') ||
    desc.includes('vendor benefits') ||
    desc.includes('level bonus')
  ) {
    return 'vendor_benefits';
  }

  return null;
};

const getMemberTokenCount = (member: any): number => {
  if (!member) return 0;
  if (member.token !== undefined && member.token !== null) return Number(member.token) || 0;
  if (member.tokens !== undefined && member.tokens !== null) return Number(member.tokens) || 0;
  if (member.referral_tokens !== undefined && member.referral_tokens !== null) {
    return Number(member.referral_tokens) || 0;
  }
  return 0;
};

const getMemberLevelRank = (member: any): number => {
  if (!member) return 0;
  return Number(member.level ?? member.rank_level ?? member.Rank ?? 0) || 0;
};

const VendorOverview: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isStackedLayout = useMediaQuery(theme.breakpoints.down('lg'));
  const detailSectionRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVendorKey, setSelectedVendorKey] = useState<string | null>(null);
  const [selectedIncomeCategory, setSelectedIncomeCategory] = useState<IncomeCategoryKey>('overall');
  const [fromDate, setFromDate] = useState<string | null>(null);
  const [toDate, setToDate] = useState<string | null>(null);
  const [mobilePage, setMobilePage] = useState(1);
  const [levelRoiPage, setLevelRoiPage] = useState(1);
  const [addOnDialogOpen, setAddOnDialogOpen] = useState(false);

  const handleSelectVendor = (key: string) => {
    setSelectedVendorKey(key);
    setMobilePage(1);
    setLevelRoiPage(1);
    if (isStackedLayout && detailSectionRef.current) {
      setTimeout(() => {
        detailSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  useEffect(() => {
    setMobilePage(1);
  }, [selectedIncomeCategory, fromDate, toDate]);

  const { data: allMembers = [], isLoading: isMembersLoading } = useGetAllMembersDetails();
  const { data: allTransactions = [], isLoading: isTxLoading } = useGetAllTransactionDetails();

  // Strictly filter for Active Vendors (exclude ADMIN / ADMIN_01)
  const activeVendors = useMemo(() => {
    if (!Array.isArray(allMembers)) return [];
    return allMembers.filter((m: any) => {
      const role = String(m.role || '').toUpperCase();
      const status = String(m.status || '').toLowerCase();
      return role !== 'ADMIN' && role !== 'ADMIN_01' && status === 'active';
    });
  }, [allMembers]);

  // Build quick lookup map for member_code resolution
  const memberMap = useMemo(() => {
    const map = new Map<string, any>();
    (allMembers || []).forEach((m: any) => {
      if (m.Member_id) map.set(String(m.Member_id).trim(), m);
      if (m.member_id) map.set(String(m.member_id).trim(), m);
      if (m.member_code) map.set(String(m.member_code).trim(), m);
      if (m.mobileno) map.set(String(m.mobileno).trim(), m);
    });
    return map;
  }, [allMembers]);

  // Search filter on active vendors
  const filteredVendors = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return activeVendors;
    return activeVendors.filter((v: any) => {
      const name = String(v.Name || v.name || '').toLowerCase();
      const id = String(v.Member_id || v.member_id || '').toLowerCase();
      const code = String(v.member_code || '').toLowerCase();
      const phone = String(v.mobileno || v.contactno || '').toLowerCase();
      return name.includes(q) || id.includes(q) || code.includes(q) || phone.includes(q);
    });
  }, [activeVendors, searchQuery]);

  // Select the first active vendor automatically once loaded if none is selected
  useEffect(() => {
    if (!selectedVendorKey && activeVendors.length > 0) {
      const first = activeVendors[0];
      setSelectedVendorKey(String(first.Member_id || first.member_id || first.member_code));
    }
  }, [activeVendors, selectedVendorKey]);

  const selectedVendor = useMemo(() => {
    if (!selectedVendorKey) return null;
    return (
      activeVendors.find(
        (v: any) =>
          String(v.Member_id || '') === selectedVendorKey ||
          String(v.member_id || '') === selectedVendorKey ||
          String(v.member_code || '') === selectedVendorKey
      ) || null
    );
  }, [activeVendors, selectedVendorKey]);

  const queryVendorId = selectedVendor
    ? String(selectedVendor.Member_id || selectedVendor.member_id || selectedVendor.member_code)
    : null;

  // Fetch upline hierarchy from backend
  const { data: uplinesData, isLoading: isUplinesLoading } = useGetVendorUplines(queryVendorId);

  // Fetch Level ROI schedules received by this vendor
  const { data: levelRoiSchedulesRaw = [], isLoading: isLevelRoiLoading } = useGetLevelRoiSchedules(
    queryVendorId || undefined
  );

  // Fetch Add-On packages for this vendor
  const { data: memberAddOns = [], isLoading: isAddOnsLoading } = useGetMemberAddOns(
    queryVendorId || undefined
  );
  const [bondDialogOpen, setBondDialogOpen] = useState(false);

  const primaryPkgAmount = Number(selectedVendor?.package_value || selectedVendor?.amount || 0);
  const addOnsTotalAmount = useMemo(
    () => (memberAddOns || []).reduce((sum: number, a: any) => sum + (Number(a?.amount) || 0), 0),
    [memberAddOns]
  );
  const totalActivePkgAmount = primaryPkgAmount + addOnsTotalAmount;

  // Fallback local upline builder if API returns empty or while loading
  const resolvedUplines = useMemo(() => {
    if (Array.isArray(uplinesData?.uplines) && uplinesData.uplines.length > 0) {
      return uplinesData.uplines;
    }
    if (!selectedVendor) return [];

    const chain: any[] = [];
    const visited = new Set<string>();
    let currentSponsorId = String(
      selectedVendor.Sponsor_code || selectedVendor.sponsor_id || selectedVendor.introducer || ''
    ).trim();
    let lvl = 1;

    while (currentSponsorId && lvl <= 10 && !visited.has(currentSponsorId)) {
      visited.add(currentSponsorId);
      const sponsorObj = memberMap.get(currentSponsorId);
      if (!sponsorObj) break;
      chain.push({
        level: lvl,
        id: sponsorObj.Member_id || sponsorObj.member_id,
        member_code: sponsorObj.member_code || sponsorObj.Member_id,
        name: sponsorObj.Name || sponsorObj.name || 'Unknown',
        token: getMemberTokenCount(sponsorObj),
        rank_level: getMemberLevelRank(sponsorObj),
        status: sponsorObj.status,
      });
      currentSponsorId = String(
        sponsorObj.Sponsor_code || sponsorObj.sponsor_id || sponsorObj.introducer || ''
      ).trim();
      lvl++;
    }
    return chain;
  }, [uplinesData, selectedVendor, memberMap]);

  // All IDs belonging to the selected vendor for transaction matching
  const selectedVendorIds = useMemo(() => {
    const ids = new Set<string>();
    if (!selectedVendor) return ids;
    if (selectedVendor.Member_id) ids.add(String(selectedVendor.Member_id).trim());
    if (selectedVendor.member_id) ids.add(String(selectedVendor.member_id).trim());
    if (selectedVendor.member_code) ids.add(String(selectedVendor.member_code).trim());
    if (selectedVendor.mobileno) ids.add(String(selectedVendor.mobileno).trim());
    return ids;
  }, [selectedVendor]);

  // Summarize Level ROI schedules (received so far, pending amount & remaining days, source vendor breakdown)
  const vendorLevelRoiData = useMemo(() => {
    const rawList: any[] = Array.isArray(levelRoiSchedulesRaw) ? levelRoiSchedulesRaw : [];
    const matched = rawList.filter((s: any) => {
      if (!s || selectedVendorIds.size === 0) return false;
      const sponsorId = String(s.sponsor_id || '').trim();
      return sponsorId ? selectedVendorIds.has(sponsorId) : true;
    });

    let totalReceived = 0;
    let totalScheduled = 0;
    let totalPending = 0;
    let activeDailyTotal = 0;
    let activeCount = 0;
    let completedCount = 0;
    let maxRemainingDays = 0;

    const schedules = matched
      .map((s: any) => {
        const targetDays = Number(s.target_days) || 100;
        const paidDays = Number(s.payout_count) || 0;
        const remainingDays = Math.max(0, targetDays - paidDays);
        const dailyAmt = Number(s.daily_amount) || 0;
        const totalAmt = Number(s.total_amount) || Math.round(dailyAmt * targetDays * 100) / 100;
        const paidAmt = Number(s.total_paid) > 0 ? Number(s.total_paid) : Math.round(dailyAmt * paidDays * 100) / 100;
        const pendingAmt = Math.max(0, Math.round((totalAmt - paidAmt) * 100) / 100);
        const progressPct = targetDays > 0 ? Math.min(100, Math.round((paidDays / targetDays) * 100)) : 0;

        const fromId = String(s.from_member_id || '').trim();
        const fromMember = memberMap.get(fromId);
        const fromName = String(
          fromMember?.Name || fromMember?.name || s.from_member_name || 'Vendor'
        ).trim();
        const fromCode = String(fromMember?.member_code || fromId || '-').trim();

        const isCompleted = String(s.status || '').toLowerCase() === 'completed' || remainingDays === 0;
        if (isCompleted) {
          completedCount++;
        } else {
          activeCount++;
          activeDailyTotal += dailyAmt;
          if (remainingDays > maxRemainingDays) maxRemainingDays = remainingDays;
        }

        totalReceived += paidAmt;
        totalScheduled += totalAmt;
        totalPending += pendingAmt;

        return {
          ...s,
          _idKey: s.schedule_id || s._id || `${fromId}-${s.level}`,
          fromName,
          fromCode,
          fromId,
          targetDays,
          paidDays,
          remainingDays,
          dailyAmt,
          totalAmt,
          paidAmt,
          pendingAmt,
          progressPct,
          isCompleted,
        };
      })
      .sort((a, b) => Number(a.level || 0) - Number(b.level || 0) || b.remainingDays - a.remainingDays);

    return {
      schedules,
      totalReceived: Math.round(totalReceived * 100) / 100,
      totalScheduled: Math.round(totalScheduled * 100) / 100,
      totalPending: Math.round(totalPending * 100) / 100,
      activeDailyTotal: Math.round(activeDailyTotal * 100) / 100,
      activeCount,
      completedCount,
      maxRemainingDays,
    };
  }, [levelRoiSchedulesRaw, selectedVendorIds, memberMap]);

  // Extract and classify all income transactions for the selected vendor
  const vendorIncomeData = useMemo(() => {
    const buckets: Record<Exclude<IncomeCategoryKey, 'overall'>, any[]> = {
      daily_incentive: [],
      vendor_level_benefits: [],
      referral_benefits: [],
      vendor_benefits: [],
    };
    const totals: Record<IncomeCategoryKey, number> = {
      overall: 0,
      daily_incentive: 0,
      vendor_level_benefits: 0,
      referral_benefits: 0,
      vendor_benefits: 0,
    };
    const lifetimeTotals: Record<IncomeCategoryKey, number> = {
      overall: 0,
      daily_incentive: 0,
      vendor_level_benefits: 0,
      referral_benefits: 0,
      vendor_benefits: 0,
    };

    if (!selectedVendor || !Array.isArray(allTransactions)) {
      return { buckets, totals, lifetimeTotals, overallList: [] };
    }

    const overallList: any[] = [];

    const fromBound = fromDate ? parseAnyDate(fromDate) : null;
    if (fromBound) fromBound.setHours(0, 0, 0, 0);
    const toBound = toDate ? parseAnyDate(toDate) : null;
    if (toBound) toBound.setHours(23, 59, 59, 999);

    allTransactions.forEach((tx: any) => {
      if (!tx || typeof tx !== 'object') return;
      const txMemberId = String(tx.member_id || '').trim();
      if (!selectedVendorIds.has(txMemberId)) return;

      const category = classifyIncomeTransaction(tx);
      if (!category || category === 'overall') return;

      const amt = extractTransactionAmount(tx);
      if (amt <= 0) return;

      lifetimeTotals[category] += amt;
      lifetimeTotals.overall += amt;

      // Date range filter
      if (fromBound || toBound) {
        const txDate = parseAnyDate(tx.transaction_date || tx.createdAt);
        if (!txDate) return;
        if (fromBound && txDate < fromBound) return;
        if (toBound && txDate > toBound) return;
      }

      const enrichedTx = {
        ...tx,
        _computedCategory: category,
        _computedAmount: amt,
      };

      buckets[category].push(enrichedTx);
      totals[category] += amt;
      totals.overall += amt;
      overallList.push(enrichedTx);
    });

    // Sort newest first
    const sortDesc = (a: any, b: any) => {
      const da = new Date(a.createdAt || a.transaction_date || 0).getTime();
      const db = new Date(b.createdAt || b.transaction_date || 0).getTime();
      return db - da;
    };

    overallList.sort(sortDesc);
    Object.values(buckets).forEach((arr) => arr.sort(sortDesc));

    return { buckets, totals, lifetimeTotals, overallList };
  }, [selectedVendor, selectedVendorIds, allTransactions, fromDate, toDate]);

  // Filtered transactions matching the dropdown selection
  const displayedTransactions = useMemo(() => {
    if (selectedIncomeCategory === 'overall') {
      return vendorIncomeData.overallList;
    }
    return vendorIncomeData.buckets[selectedIncomeCategory] || [];
  }, [selectedIncomeCategory, vendorIncomeData]);

  const currentConsolidatedAmount = vendorIncomeData.totals[selectedIncomeCategory] || 0;

  const selectedCategoryLabel =
    INCOME_CATEGORY_OPTIONS.find((opt) => opt.value === selectedIncomeCategory)?.label ||
    'Overall Income';

  // Keyboard navigation inside active vendors list
  const handleListKeyDown = (e: KeyboardEvent<HTMLDivElement>, index: number) => {
    if (e.key === 'ArrowDown' && index < filteredVendors.length - 1) {
      e.preventDefault();
      const nextVendor = filteredVendors[index + 1];
      const nextKey = String(nextVendor.Member_id || nextVendor.member_id || nextVendor.member_code);
      document.getElementById(`vendor-overview-item-${nextKey}`)?.focus();
    } else if (e.key === 'ArrowUp' && index > 0) {
      e.preventDefault();
      const prevVendor = filteredVendors[index - 1];
      const prevKey = String(prevVendor.Member_id || prevVendor.member_id || prevVendor.member_code);
      document.getElementById(`vendor-overview-item-${prevKey}`)?.focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const targetVendor = filteredVendors[index];
      const targetKey = String(
        targetVendor.Member_id || targetVendor.member_id || targetVendor.member_code
      );
      handleSelectVendor(targetKey);
    }
  };

  // Global stats across all active vendors
  const totalActiveTokens = useMemo(
    () => activeVendors.reduce((acc: number, v: any) => acc + getMemberTokenCount(v), 0),
    [activeVendors]
  );

  const columns: TableColumn<any>[] = [
    {
      name: '#',
      selector: (_row, index) => (index ?? 0) + 1,
      width: '55px',
      center: true,
    },
    {
      name: 'Date',
      selector: (row) => row.transaction_date || row.createdAt || '',
      sortable: true,
      minWidth: '125px',
      cell: (row) => (
        <Typography variant="body2" sx={{ color: '#475569', fontSize: '0.82rem', fontWeight: 500 }}>
          {getFormattedDate(row.transaction_date || row.createdAt)}
        </Typography>
      ),
    },
    {
      name: 'Transaction ID',
      selector: (row) => row.transaction_id || '',
      minWidth: '165px',
      wrap: true,
      cell: (row) => (
        <Typography
          variant="caption"
          sx={{ fontFamily: 'monospace', fontWeight: 600, color: '#0f172a', wordBreak: 'break-all' }}
        >
          {row.transaction_id || '-'}
        </Typography>
      ),
    },
    {
      name: 'Category',
      selector: (row) => row._computedCategory,
      minWidth: '155px',
      cell: (row) => {
        const cat = row._computedCategory as IncomeCategoryKey;
        const cfg = CATEGORY_BADGE_CONFIG[cat] || { label: row.transaction_type || 'Income', bg: '#f1f5f9', color: '#475569' };
        return (
          <Chip
            label={cfg.label}
            size="small"
            sx={{
              bgcolor: cfg.bg,
              color: cfg.color,
              fontWeight: 700,
              fontSize: '0.72rem',
            }}
          />
        );
      },
    },
    {
      name: 'Description',
      selector: (row) => row.description || '',
      minWidth: '240px',
      wrap: true,
      cell: (row) => (
        <Typography variant="body2" sx={{ color: '#334155', fontSize: '0.82rem', py: 0.5 }}>
          {formatVendorDescription(row.description)}
        </Typography>
      ),
    },
    {
      name: 'Amount',
      selector: (row) => row._computedAmount,
      sortable: true,
      right: true,
      minWidth: '115px',
      cell: (row) => (
        <Typography sx={{ fontWeight: 800, color: '#15803d', fontSize: '0.9rem' }}>
          ₹{Number(row._computedAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </Typography>
      ),
    },
    {
      name: 'Status',
      selector: (row) => row.status || 'Completed',
      center: true,
      width: '110px',
      cell: (row) => (
        <Chip
          label={row.status || 'Completed'}
          size="small"
          color="success"
          variant="outlined"
          sx={{ fontWeight: 700, fontSize: '0.72rem' }}
        />
      ),
    },
  ];

  if (isMembersLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '70vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        px: { xs: 1.25, sm: 2, md: 3 },
        pt: { xs: 1.5, sm: 2, md: 3 },
        pb: 4,
        mt: { xs: 3, sm: 4, md: 4 },
        bgcolor: '#f8fafc',
        minHeight: '100vh',
        overflowX: 'hidden',
      }}
    >
      {/* Top Header & KPI Cards */}
      <Box sx={{ mb: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 0.5 }}>
          <TrendingUpIcon sx={{ color: '#0a2558', fontSize: { xs: 26, sm: 30 } }} />
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              color: '#1e293b',
              fontSize: { xs: '1.3rem', sm: '1.6rem', md: '1.8rem' },
              letterSpacing: '-0.02em',
            }}
          >
            Vendors Overview
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ color: '#64748b', fontSize: { xs: '0.82rem', sm: '0.875rem' } }}>
          Select any active vendor to inspect their tokens, level rank, upline vendors, and filtered income totals on a single page.
        </Typography>
      </Box>

      {/* Network Summary Strip */}
      <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: { xs: 2, sm: 3 } }}>
        <Grid item xs={6} sm={6} md={4}>
          <Card sx={{ borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', height: '100%' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.2, sm: 2 }, py: { xs: 1.5, sm: 2 }, px: { xs: 1.5, sm: 2 } }}>
              <Avatar sx={{ bgcolor: '#e0f2fe', color: '#0284c7', width: { xs: 38, sm: 46 }, height: { xs: 38, sm: 46 } }}>
                <GroupIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.65rem', sm: '0.75rem' }, display: 'block' }}>
                  Active Vendors
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', fontSize: { xs: '1.15rem', sm: '1.5rem' } }}>
                  {activeVendors.length}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={6} sm={6} md={4}>
          <Card sx={{ borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.03)', height: '100%' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.2, sm: 2 }, py: { xs: 1.5, sm: 2 }, px: { xs: 1.5, sm: 2 } }}>
              <TokenCoin value={totalActiveTokens} size={isMobile ? 36 : 46} />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.65rem', sm: '0.75rem' }, display: 'block' }}>
                  Total Tokens
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#b45309', fontSize: { xs: '1.1rem', sm: '1.5rem' }, wordBreak: 'break-word' }}>
                  {totalActiveTokens.toLocaleString('en-IN')}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: '14px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, sm: 2 }, py: { xs: 1.5, sm: 2 }, px: { xs: 1.5, sm: 2 } }}>
              <Avatar sx={{ bgcolor: '#dcfce7', color: '#15803d', width: { xs: 38, sm: 46 }, height: { xs: 38, sm: 46 } }}>
                <StorefrontIcon sx={{ fontSize: { xs: 20, sm: 24 } }} />
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase', fontSize: { xs: '0.65rem', sm: '0.75rem' }, display: 'block' }}>
                  Selected Vendor
                </Typography>
                <Typography variant="h6" noWrap sx={{ fontWeight: 800, color: '#0f172a', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                  {selectedVendor ? `${selectedVendor.Name || selectedVendor.name}` : 'None Selected'}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Master-Detail Single-Page Split Grid */}
      <Grid container spacing={2.5} alignItems="flex-start">
        {/* LEFT PANEL: Active Vendors List */}
        <Grid item xs={12} lg={4}>
          <Card
            sx={{
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
              overflow: 'hidden',
            }}
          >
            <Box sx={{ p: 2, bgcolor: '#0a2558', color: '#ffffff' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Active Vendors ({filteredVendors.length})
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)' }}>
                Click or use arrow keys to inspect vendor
              </Typography>
            </Box>

            <Box sx={{ p: 1.5, borderBottom: '1px solid #e2e8f0', bgcolor: '#ffffff' }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search by Name, Code (56xxxx), Phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#64748b', fontSize: 20 }} />
                    </InputAdornment>
                  ),
                }}
              />
            </Box>

            <Box
              role="listbox"
              aria-label="Active Vendors List"
              sx={{
                maxHeight: { xs: '280px', sm: '340px', lg: '680px' },
                overflowY: 'auto',
                p: 1.2,
                bgcolor: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
              }}
            >
              {filteredVendors.length === 0 ? (
                <Typography variant="body2" sx={{ color: '#64748b', textAlign: 'center', py: 4 }}>
                  No active vendors match your search.
                </Typography>
              ) : (
                filteredVendors.map((vendor: any, idx: number) => {
                  const vKey = String(vendor.Member_id || vendor.member_id || vendor.member_code);
                  const isSelected = selectedVendorKey === vKey;
                  const vTokens = getMemberTokenCount(vendor);
                  const vLevel = getMemberLevelRank(vendor);
                  const pkg = Number(vendor.package_value || vendor.amount || 0);

                  return (
                    <Paper
                      id={`vendor-overview-item-${vKey}`}
                      key={vKey}
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={0}
                      onClick={() => handleSelectVendor(vKey)}
                      onKeyDown={(e) => handleListKeyDown(e, idx)}
                      elevation={0}
                      sx={{
                        p: { xs: 1.25, sm: 1.6 },
                        borderRadius: '12px',
                        cursor: 'pointer',
                        border: isSelected ? '2px solid #FE8001' : '1px solid #e2e8f0',
                        bgcolor: isSelected ? '#fff7ed' : '#ffffff',
                        transition: 'all 0.15s ease',
                        outline: 'none',
                        '&:hover': {
                          borderColor: isSelected ? '#FE8001' : '#94a3b8',
                          bgcolor: isSelected ? '#fff7ed' : '#f1f5f9',
                        },
                        '&:focus-visible': {
                          boxShadow: '0 0 0 3px rgba(254, 128, 1, 0.35)',
                        },
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            variant="subtitle2"
                            noWrap
                            sx={{ fontWeight: 800, color: '#0f172a', fontSize: '0.92rem' }}
                          >
                            {vendor.Name || vendor.name || 'Unnamed Vendor'}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#64748b', display: 'block', fontWeight: 600, wordBreak: 'break-word' }}>
                            Code: <span style={{ color: '#0284c7' }}>{vendor.member_code || vKey}</span> • ID: {vendor.Member_id}
                          </Typography>
                        </Box>
                        <Chip
                          label={`Lvl ${vLevel}`}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            bgcolor: '#ede9fe',
                            color: '#6d28d9',
                            height: '22px',
                            flexShrink: 0,
                          }}
                        />
                      </Box>

                      <Box
                        sx={{
                          mt: 1.2,
                          pt: 1,
                          borderTop: '1px dashed #e2e8f0',
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 0.5,
                        }}
                      >
                        <Typography variant="caption" sx={{ color: '#475569', fontWeight: 600 }}>
                          Pkg: ₹{pkg.toLocaleString('en-IN')}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                          <TokenCoin value={vTokens} size={18} />
                          <Typography variant="caption" sx={{ fontWeight: 800, color: '#b45309' }}>
                            {vTokens} Tokens
                          </Typography>
                        </Box>
                      </Box>
                    </Paper>
                  );
                })
              )}
            </Box>
          </Card>
        </Grid>

        {/* RIGHT PANEL: Selected Vendor Details & Income Breakdown */}
        <Grid item xs={12} lg={8} ref={detailSectionRef} sx={{ scrollMarginTop: { xs: '76px', sm: '88px' } }}>
          {!selectedVendor ? (
            <Card sx={{ borderRadius: '16px', p: { xs: 3, sm: 6 }, textAlign: 'center', border: '1px solid #e2e8f0' }}>
              <Typography variant="h6" sx={{ color: '#475569', fontWeight: 700 }}>
                Select an Active Vendor
              </Typography>
              <Typography variant="body2" sx={{ color: '#94a3b8', mt: 0.5 }}>
                Click any vendor from the list to view tokens, rank level, uplines, and income breakdown.
              </Typography>
            </Card>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, sm: 2.5 } }}>
              {/* 1. Vendor Core Info, Tokens, Rank & Wallets */}
              <Card
                sx={{
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <CardContent sx={{ p: { xs: 1.75, sm: 3 } }}>
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1.5,
                      pb: 2,
                      borderBottom: '1px solid #f1f5f9',
                    }}
                  >
                    <Box sx={{ minWidth: 0, flex: '1 1 220px' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', fontSize: { xs: '1.15rem', sm: '1.5rem' }, wordBreak: 'break-word' }}>
                          {selectedVendor.Name || selectedVendor.name}
                        </Typography>
                        <Chip
                          label="Active"
                          size="small"
                          color="success"
                          sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                        />
                      </Box>
                      <Typography variant="body2" sx={{ color: '#64748b', mt: 0.5, fontSize: { xs: '0.78rem', sm: '0.875rem' }, wordBreak: 'break-word' }}>
                        Vendor Code: <strong>{selectedVendor.member_code || '-'}</strong> | Phone / ID:{' '}
                        <strong>{selectedVendor.Member_id}</strong> | Joined:{' '}
                        <strong>{getFormattedDate(selectedVendor.Date_of_joining || selectedVendor.createdAt)}</strong>
                      </Typography>
                    </Box>

                    <Box sx={{ textAlign: { xs: 'left', sm: 'right' }, display: 'flex', flexDirection: 'column', alignItems: { xs: 'flex-start', sm: 'flex-end' }, gap: 0.8 }}>
                      <Box>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                          Active Package
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#0a2558', fontSize: { xs: '1.05rem', sm: '1.25rem' } }}>
                          ₹{totalActivePkgAmount.toLocaleString('en-IN')}
                        </Typography>
                        {addOnsTotalAmount > 0 && (
                          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block', fontSize: '0.72rem' }}>
                            Primary: ₹{primaryPkgAmount.toLocaleString('en-IN')} + Add-On: ₹{addOnsTotalAmount.toLocaleString('en-IN')}
                          </Typography>
                        )}
                      </Box>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<WorkspacePremiumIcon sx={{ fontSize: 16 }} />}
                          onClick={() => setBondDialogOpen(true)}
                          sx={{
                            background: 'linear-gradient(135deg, #FE8001 0%, #EA580C 100%)',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            textTransform: 'none',
                            borderRadius: '8px',
                            px: 1.6,
                            py: 0.6,
                            boxShadow: '0 2px 8px rgba(254,128,1,0.28)',
                            '&:hover': { background: 'linear-gradient(135deg, #EA580C 0%, #C2410C 100%)' },
                          }}
                        >
                          FD Bond
                        </Button>
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<AddShoppingCartIcon sx={{ fontSize: 16 }} />}
                          onClick={() => setAddOnDialogOpen(true)}
                          sx={{
                            background: 'linear-gradient(135deg, #0a2558 0%, #1e3a8a 100%)',
                            color: '#ffffff',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            textTransform: 'none',
                            borderRadius: '8px',
                            px: 1.6,
                            py: 0.6,
                            boxShadow: '0 2px 8px rgba(10,37,88,0.25)',
                            '&:hover': { background: 'linear-gradient(135deg, #1e3a8a 0%, #0a2558 100%)' },
                          }}
                        >
                          Add-On Package
                        </Button>
                      </Box>
                    </Box>
                  </Box>

                  {/* Metrics Grid: Tokens, Level, Earning Wallet, Vendor Wallet */}
                  <Grid container spacing={{ xs: 1.2, sm: 2 }} sx={{ mt: 1 }}>
                    <Grid item xs={6} sm={3}>
                      <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#fffbeb', border: '1px solid #fde68a', height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                          <TokenCoin value={getMemberTokenCount(selectedVendor)} size={isMobile ? 18 : 22} />
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#92400e', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
                            TOKENS
                          </Typography>
                        </Box>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#b45309', mt: 0.5, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                          {getMemberTokenCount(selectedVendor).toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                      <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#f5f3ff', border: '1px solid #ddd6fe', height: '100%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                          <EmojiEventsIcon sx={{ fontSize: { xs: 16, sm: 18 }, color: '#7c3aed' }} />
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#5b21b6', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
                            LEVEL RANK
                          </Typography>
                        </Box>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#6d28d9', mt: 0.5, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                          Level {getMemberLevelRank(selectedVendor)}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                      <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#f0fdf4', border: '1px solid #bbf7d0', height: '100%' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#166534', fontSize: { xs: '0.68rem', sm: '0.75rem' }, display: 'block' }}>
                          EARNING WALLET
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#15803d', mt: 0.5, fontSize: { xs: '0.98rem', sm: '1.25rem' }, wordBreak: 'break-word' }}>
                          ₹{Number(selectedVendor.earning_wallet || 0).toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                      <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#f0f9ff', border: '1px solid #bae6fd', height: '100%' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#075985', fontSize: { xs: '0.68rem', sm: '0.75rem' }, display: 'block' }}>
                          VENDOR WALLET
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#0284c7', mt: 0.5, fontSize: { xs: '0.98rem', sm: '1.25rem' }, wordBreak: 'break-word' }}>
                          ₹{Number(selectedVendor.vendor_wallet || 0).toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  {/* 2. Upline Vendors Chain */}
                  <Box sx={{ mt: 2.5, pt: 2, borderTop: '1px solid #f1f5f9' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                      <AccountTreeIcon sx={{ color: '#0284c7', fontSize: 20 }} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1e293b' }}>
                        Upline Vendors Hierarchy ({resolvedUplines.length})
                      </Typography>
                      {isUplinesLoading && <CircularProgress size={14} sx={{ ml: 1 }} />}
                    </Box>

                    {resolvedUplines.length === 0 ? (
                      <Typography variant="body2" sx={{ color: '#94a3b8', fontStyle: 'italic' }}>
                        No upline vendors assigned (Top-level / Root Vendor).
                      </Typography>
                    ) : (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: { xs: 0.8, sm: 1 } }}>
                        {resolvedUplines.map((up: any, i: number) => (
                          <React.Fragment key={`${up.id}-${up.level}`}>
                            <Paper
                              elevation={0}
                              sx={{
                                px: { xs: 1.1, sm: 1.5 },
                                py: 0.8,
                                borderRadius: '10px',
                                bgcolor: i === 0 ? '#eff6ff' : '#f8fafc',
                                border: i === 0 ? '1px solid #93c5fd' : '1px solid #e2e8f0',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                maxWidth: '100%',
                              }}
                            >
                              <Chip
                                label={`L${up.level}`}
                                size="small"
                                sx={{
                                  height: '20px',
                                  fontSize: '0.68rem',
                                  fontWeight: 800,
                                  bgcolor: i === 0 ? '#0284c7' : '#475569',
                                  color: '#ffffff',
                                  flexShrink: 0,
                                }}
                              />
                              <Box sx={{ minWidth: 0 }}>
                                <Typography variant="caption" noWrap sx={{ fontWeight: 700, color: '#0f172a', display: 'block', lineHeight: 1.2 }}>
                                  {up.name}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.7rem', wordBreak: 'break-word' }}>
                                  {up.member_code || up.id} {up.token !== undefined ? `• ${up.token} Tkn` : ''}
                                </Typography>
                              </Box>
                            </Paper>
                            {i < resolvedUplines.length - 1 && (
                              <ArrowForwardIcon sx={{ fontSize: 16, color: '#94a3b8', display: { xs: 'none', sm: 'inline-flex' } }} />
                            )}
                          </React.Fragment>
                        ))}
                      </Box>
                    )}
                  </Box>
                </CardContent>
              </Card>

              {/* 2b. Vendor Level ROI Received & Pending Days Container */}
              <Card
                sx={{
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1,
                      mb: 2,
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TrendingUpIcon sx={{ color: '#0369a1', fontSize: 21 }} />
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0f172a' }}>
                        Level ROI Earnings &amp; Pending Schedule ({vendorLevelRoiData.schedules.length})
                      </Typography>
                      {isLevelRoiLoading && <CircularProgress size={15} sx={{ ml: 0.5 }} />}
                    </Box>

                    {vendorLevelRoiData.schedules.length > 0 && (
                      <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                        <Chip
                          size="small"
                          label={`${vendorLevelRoiData.activeCount} Active`}
                          sx={{ bgcolor: '#dbeafe', color: '#1d4ed8', fontWeight: 700, fontSize: '0.72rem' }}
                        />
                        <Chip
                          size="small"
                          label={`${vendorLevelRoiData.completedCount} Completed`}
                          sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: '0.72rem' }}
                        />
                      </Box>
                    )}
                  </Box>

                  {/* Summary Metrics */}
                  <Grid container spacing={{ xs: 1.2, sm: 1.75 }} sx={{ mb: 2 }}>
                    <Grid item xs={6} sm={3}>
                      <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#166534', display: 'block', fontSize: { xs: '0.68rem', sm: '0.72rem' } }}>
                          LEVEL ROI RECEIVED
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#15803d', mt: 0.35, fontSize: { xs: '1rem', sm: '1.2rem' } }}>
                          ₹{vendorLevelRoiData.totalReceived.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                      <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#fff7ed', border: '1px solid #fed7aa' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#9a3412', display: 'block', fontSize: { xs: '0.68rem', sm: '0.72rem' } }}>
                          PENDING LEVEL ROI
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#ea580c', mt: 0.35, fontSize: { xs: '1rem', sm: '1.2rem' } }}>
                          ₹{vendorLevelRoiData.totalPending.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                      <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#1d4ed8', display: 'block', fontSize: { xs: '0.68rem', sm: '0.72rem' } }}>
                          DAILY LEVEL ROI
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e40af', mt: 0.35, fontSize: { xs: '1rem', sm: '1.2rem' } }}>
                          ₹{vendorLevelRoiData.activeDailyTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/day
                        </Typography>
                      </Box>
                    </Grid>

                    <Grid item xs={6} sm={3}>
                      <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#faf5ff', border: '1px solid #e9d5ff' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#6b21a8', display: 'block', fontSize: { xs: '0.68rem', sm: '0.72rem' } }}>
                          MAX PENDING DAYS
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#7e22ce', mt: 0.35, fontSize: { xs: '1rem', sm: '1.2rem' } }}>
                          {vendorLevelRoiData.schedules.length === 0
                            ? '0 Days'
                            : vendorLevelRoiData.maxRemainingDays > 0
                            ? `${vendorLevelRoiData.maxRemainingDays} Days`
                            : 'All Completed'}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  {/* Source Vendor Breakdown (10 per page with Prev / Next) */}
                  {vendorLevelRoiData.schedules.length === 0 ? (
                    <Typography variant="body2" sx={{ color: '#94a3b8', fontStyle: 'italic' }}>
                      No Level ROI schedules found for this vendor yet.
                    </Typography>
                  ) : (
                    (() => {
                      const pageSize = 10;
                      const totalItems = vendorLevelRoiData.schedules.length;
                      const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
                      const safePage = Math.min(levelRoiPage, totalPages);
                      const startIdx = (safePage - 1) * pageSize;
                      const paginatedSchedules = vendorLevelRoiData.schedules.slice(startIdx, startIdx + pageSize);

                      return (
                        <>
                          {isMobile ? (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                              {paginatedSchedules.map((sch: any) => (
                                <Paper
                                  key={sch._idKey}
                                  elevation={0}
                                  sx={{
                                    p: 1.4,
                                    borderRadius: '12px',
                                    border: '1px solid #e2e8f0',
                                    bgcolor: '#f8fafc',
                                  }}
                                >
                                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 0.75 }}>
                                    <Box sx={{ minWidth: 0 }}>
                                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#0f172a' }}>
                                        From: {sch.fromName} ({sch.fromCode})
                                      </Typography>
                                      <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                                        L{sch.level} • {sch.total_percentage}% of ₹{Number(sch.package_amount || 0).toLocaleString('en-IN')} • ₹{sch.dailyAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}/day
                                      </Typography>
                                    </Box>
                                    <Chip
                                      size="small"
                                      label={sch.isCompleted ? 'Completed' : `${sch.remainingDays}d Left`}
                                      sx={{
                                        height: 22,
                                        fontWeight: 800,
                                        fontSize: '0.7rem',
                                        bgcolor: sch.isCompleted ? '#dcfce7' : '#ffedd5',
                                        color: sch.isCompleted ? '#15803d' : '#c2410c',
                                        flexShrink: 0,
                                      }}
                                    />
                                  </Box>

                                  <LinearProgress
                                    variant="determinate"
                                    value={sch.progressPct}
                                    sx={{
                                      height: 6,
                                      borderRadius: 999,
                                      bgcolor: '#e2e8f0',
                                      mb: 0.85,
                                      '& .MuiLinearProgress-bar': {
                                        bgcolor: sch.isCompleted ? '#16a34a' : '#0284c7',
                                        borderRadius: 999,
                                      },
                                    }}
                                  />

                                  <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.75 }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#15803d' }}>
                                      Got: ₹{sch.paidAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })} ({sch.paidDays}/{sch.targetDays}d)
                                    </Typography>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#ea580c' }}>
                                      Pending: ₹{sch.pendingAmt.toLocaleString('en-IN', { minimumFractionDigits: 2 })} ({sch.remainingDays}d)
                                    </Typography>
                                  </Box>
                                </Paper>
                              ))}
                            </Box>
                          ) : (
                            <Box sx={{ width: '100%', overflowX: 'auto', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                              <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                                <Box component="thead" sx={{ bgcolor: '#0a2558', color: '#ffffff' }}>
                                  <Box component="tr">
                                    <Box component="th" sx={{ p: 1.25, textAlign: 'left', fontWeight: 700 }}>Vendor</Box>
                                    <Box component="th" sx={{ p: 1.25, textAlign: 'left', fontWeight: 700 }}>Level / Rate</Box>
                                    <Box component="th" sx={{ p: 1.25, textAlign: 'right', fontWeight: 700 }}>ROI</Box>
                                    <Box component="th" sx={{ p: 1.25, textAlign: 'right', fontWeight: 700 }}>Received</Box>
                                    <Box component="th" sx={{ p: 1.25, textAlign: 'right', fontWeight: 700 }}>Pending</Box>
                                    <Box component="th" sx={{ p: 1.25, textAlign: 'center', fontWeight: 700 }}>Progress</Box>
                                    <Box component="th" sx={{ p: 1.25, textAlign: 'center', fontWeight: 700 }}>Status</Box>
                                  </Box>
                                </Box>
                                <Box component="tbody">
                                  {paginatedSchedules.map((sch: any) => (
                                    <Box
                                      component="tr"
                                      key={sch._idKey}
                                      sx={{
                                        borderBottom: '1px solid #e2e8f0',
                                        '&:hover': { bgcolor: '#f8fafc' },
                                      }}
                                    >
                                      <Box component="td" sx={{ p: 1.25 }}>
                                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#0284c7', fontSize: '0.82rem' }}>
                                          {sch.fromName}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#64748b', fontFamily: 'monospace' }}>
                                          Code: {sch.fromCode}
                                        </Typography>
                                      </Box>
                                      <Box component="td" sx={{ p: 1.25 }}>
                                        <Chip
                                          size="small"
                                          label={`Level ${sch.level} (${sch.total_percentage}%)`}
                                          sx={{ height: 22, fontSize: '0.72rem', fontWeight: 800, bgcolor: '#e0f2fe', color: '#0369a1' }}
                                        />
                                        <Typography variant="caption" sx={{ display: 'block', color: '#64748b', mt: 0.3 }}>
                                          Pkg: ₹{Number(sch.package_amount || 0).toLocaleString('en-IN')}
                                        </Typography>
                                      </Box>
                                      <Box component="td" sx={{ p: 1.25, textAlign: 'right', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                                        ₹{sch.dailyAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </Box>
                                      <Box component="td" sx={{ p: 1.25, textAlign: 'right', fontWeight: 800, color: '#15803d', whiteSpace: 'nowrap' }}>
                                        ₹{sch.paidAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </Box>
                                      <Box component="td" sx={{ p: 1.25, textAlign: 'right', fontWeight: 800, color: '#ea580c', whiteSpace: 'nowrap' }}>
                                        ₹{sch.pendingAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </Box>
                                      <Box component="td" sx={{ p: 1.25, minWidth: 120 }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#334155' }}>
                                            {sch.paidDays} / {sch.targetDays}d
                                          </Typography>
                                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b' }}>
                                            {sch.progressPct}%
                                          </Typography>
                                        </Box>
                                        <LinearProgress
                                          variant="determinate"
                                          value={sch.progressPct}
                                          sx={{
                                            height: 6,
                                            borderRadius: 999,
                                            bgcolor: '#e2e8f0',
                                            '& .MuiLinearProgress-bar': {
                                              bgcolor: sch.isCompleted ? '#16a34a' : '#0284c7',
                                              borderRadius: 999,
                                            },
                                          }}
                                        />
                                      </Box>
                                      <Box component="td" sx={{ p: 1.25, textAlign: 'center' }}>
                                        <Chip
                                          size="small"
                                          label={sch.status || (sch.isCompleted ? 'Completed' : 'Active')}
                                          sx={{
                                            height: 22,
                                            fontWeight: 700,
                                            fontSize: '0.72rem',
                                            bgcolor: sch.isCompleted ? '#dcfce7' : '#dbeafe',
                                            color: sch.isCompleted ? '#15803d' : '#1d4ed8',
                                          }}
                                        />
                                      </Box>
                                    </Box>
                                  ))}
                                </Box>
                              </Box>
                            </Box>
                          )}

                          {totalPages > 1 && (
                            <Box
                              sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 1,
                                mt: 1.5,
                                pt: 1.25,
                                borderTop: '1px solid #f1f5f9',
                              }}
                            >
                              <Button
                                size="small"
                                variant="outlined"
                                disabled={safePage <= 1}
                                onClick={() => setLevelRoiPage((p) => Math.max(1, p - 1))}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                              >
                                Prev
                              </Button>
                              <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700 }}>
                                Page {safePage} of {totalPages} ({startIdx + 1}–{Math.min(startIdx + pageSize, totalItems)} of {totalItems})
                              </Typography>
                              <Button
                                size="small"
                                variant="outlined"
                                disabled={safePage >= totalPages}
                                onClick={() => setLevelRoiPage((p) => Math.min(totalPages, p + 1))}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
                              >
                                Next
                              </Button>
                            </Box>
                          )}
                        </>
                      );
                    })()
                  )}
                </CardContent>
              </Card>

              {/* 3. Income Details Dropdown + Consolidated Total Amount + Ledger Table */}
              <Card
                sx={{
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                  {/* Controls Row */}
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      justifyContent: 'space-between',
                      alignItems: { xs: 'stretch', sm: 'center' },
                      gap: 2,
                      mb: 2.5,
                    }}
                  >
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 1 }}>
                        <PaymentsIcon sx={{ color: '#15803d' }} />
                        Income Details
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#64748b' }}>
                        Filter income stream for <strong>{selectedVendor.Name || selectedVendor.name}</strong> without leaving this page
                      </Typography>
                    </Box>

                    <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 270 } }}>
                      <InputLabel id="income-details-select-label">Income Details</InputLabel>
                      <Select
                        labelId="income-details-select-label"
                        id="income-details-select"
                        value={selectedIncomeCategory}
                        label="Income Details"
                        onChange={(e) => setSelectedIncomeCategory(e.target.value as IncomeCategoryKey)}
                        sx={{ bgcolor: '#ffffff', fontWeight: 600 }}
                      >
                        {INCOME_CATEGORY_OPTIONS.map((opt) => (
                          <MenuItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Box>

                  {/* Date Filter Row */}
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      alignItems: { xs: 'stretch', sm: 'center' },
                      gap: 1.5,
                      mb: 2.5,
                      p: { xs: 1.25, sm: 1.5 },
                      borderRadius: '12px',
                      bgcolor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(150px, 210px))' },
                        gap: 1.5,
                        flex: 1,
                        '& .MuiFormControl-root': { width: '100%' },
                      }}
                    >
                      <MuiDatePicker date={fromDate} setDate={(d) => setFromDate(d)} label="From Date" />
                      <MuiDatePicker date={toDate} setDate={(d) => setToDate(d)} label="To Date" />
                    </Box>
                    {(fromDate || toDate) && (
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => {
                          setFromDate(null);
                          setToDate(null);
                        }}
                        sx={{
                          borderColor: '#0a2558',
                          color: '#0a2558',
                          fontWeight: 700,
                          textTransform: 'none',
                          borderRadius: '8px',
                          px: 2,
                          py: 0.8,
                          width: { xs: '100%', sm: 'auto' },
                        }}
                      >
                        Reset Dates
                      </Button>
                    )}
                  </Box>

                  {/* Consolidated Total Amount Banner */}
                  <Box
                    sx={{
                      p: { xs: 2, sm: 2.5 },
                      borderRadius: '14px',
                      background: 'linear-gradient(135deg, #0a2558 0%, #1e3a8a 100%)',
                      color: '#ffffff',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1.5,
                      mb: 2.5,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="caption"
                        sx={{ color: 'rgba(255,255,255,0.8)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block' }}
                      >
                        Total Amount — {selectedCategoryLabel}
                      </Typography>
                      <Typography variant="h4" sx={{ fontWeight: 900, color: '#4ade80', mt: 0.4, fontSize: { xs: '1.55rem', sm: '1.9rem', md: '2.125rem' }, wordBreak: 'break-word' }}>
                        ₹{currentConsolidatedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                      <Chip
                        icon={<ReceiptLongIcon sx={{ color: '#ffffff !important', fontSize: 16 }} />}
                        label={`${displayedTransactions.length} Transactions`}
                        sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: '#ffffff', fontWeight: 700 }}
                      />
                    </Box>
                  </Box>

                  {/* Quick Breakdown Summary Grid */}
                  <Grid container spacing={{ xs: 1.2, sm: 1.5 }} sx={{ mb: 3 }}>
                    {[
                      { key: 'daily_incentive' as IncomeCategoryKey, title: 'Daily Incentive', color: '#0369a1', bg: '#f0f9ff' },
                      { key: 'vendor_level_benefits' as IncomeCategoryKey, title: 'Vendor Level Benefits', color: '#b45309', bg: '#fffbeb' },
                      { key: 'referral_benefits' as IncomeCategoryKey, title: 'Referral Benefits', color: '#15803d', bg: '#f0fdf4' },
                      { key: 'vendor_benefits' as IncomeCategoryKey, title: 'Vendor Benefits', color: '#6d28d9', bg: '#f5f3ff' },
                    ].map((item) => {
                      const isActiveCard = selectedIncomeCategory === item.key;
                      return (
                        <Grid item xs={6} sm={3} key={item.key}>
                          <Paper
                            elevation={0}
                            onClick={() => setSelectedIncomeCategory(item.key)}
                            sx={{
                              p: { xs: 1.2, sm: 1.4 },
                              borderRadius: '10px',
                              cursor: 'pointer',
                              bgcolor: item.bg,
                              border: isActiveCard ? `2px solid ${item.color}` : '1px solid #e2e8f0',
                              transition: 'all 0.15s ease',
                              height: '100%',
                              '&:hover': { borderColor: item.color },
                            }}
                          >
                            <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, display: 'block', fontSize: { xs: '0.7rem', sm: '0.75rem' } }}>
                              {item.title}
                            </Typography>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: item.color, mt: 0.3, fontSize: { xs: '0.95rem', sm: '1rem' }, wordBreak: 'break-word' }}>
                              ₹{(vendorIncomeData.totals[item.key] || 0).toLocaleString('en-IN')}
                            </Typography>
                          </Paper>
                        </Grid>
                      );
                    })}
                  </Grid>

                  <Divider sx={{ mb: 2 }} />

                  {/* Ledger DataTable (Desktop/Tablet) & Card List (Mobile) */}
                  {isTxLoading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                      <CircularProgress size={28} />
                    </Box>
                  ) : isMobile ? (
                    displayedTransactions.length === 0 ? (
                      <Typography variant="body2" sx={{ py: 4, color: '#64748b', textAlign: 'center' }}>
                        No {selectedCategoryLabel.toLowerCase()} transactions recorded for this vendor.
                      </Typography>
                    ) : (
                      (() => {
                        const pageSize = 10;
                        const totalPages = Math.max(1, Math.ceil(displayedTransactions.length / pageSize));
                        const safePage = Math.min(mobilePage, totalPages);
                        const pageItems = displayedTransactions.slice((safePage - 1) * pageSize, safePage * pageSize);
                        return (
                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                            {pageItems.map((row: any, idx: number) => {
                              const cat = row._computedCategory as IncomeCategoryKey;
                              const cfg = CATEGORY_BADGE_CONFIG[cat] || {
                                label: row.transaction_type || 'Income',
                                bg: '#f1f5f9',
                                color: '#475569',
                              };
                              return (
                                <Paper
                                  key={row.transaction_id || row._id || idx}
                                  elevation={0}
                                  sx={{
                                    p: 1.4,
                                    borderRadius: '12px',
                                    border: '1px solid #e2e8f0',
                                    bgcolor: '#ffffff',
                                  }}
                                >
                                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.8 }}>
                                    <Chip
                                      label={cfg.label}
                                      size="small"
                                      sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.7rem', height: '22px' }}
                                    />
                                    <Typography sx={{ fontWeight: 800, color: '#15803d', fontSize: '0.95rem' }}>
                                      ₹{Number(row._computedAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </Typography>
                                  </Box>
                                  <Typography variant="body2" sx={{ color: '#334155', fontSize: '0.8rem', mb: 0.8 }}>
                                    {formatVendorDescription(row.description)}
                                  </Typography>
                                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 0.5, pt: 0.6, borderTop: '1px dashed #e2e8f0' }}>
                                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                                      {getFormattedDate(row.transaction_date || row.createdAt)}
                                    </Typography>
                                    <Typography variant="caption" sx={{ fontFamily: 'monospace', color: '#475569', fontSize: '0.7rem', wordBreak: 'break-all' }}>
                                      {row.transaction_id || '-'}
                                    </Typography>
                                  </Box>
                                </Paper>
                              );
                            })}
                            {totalPages > 1 && (
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1 }}>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  disabled={safePage <= 1}
                                  onClick={() => setMobilePage((p) => Math.max(1, p - 1))}
                                  sx={{ textTransform: 'none', fontWeight: 700 }}
                                >
                                  Prev
                                </Button>
                                <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700 }}>
                                  Page {safePage} of {totalPages}
                                </Typography>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  disabled={safePage >= totalPages}
                                  onClick={() => setMobilePage((p) => Math.min(totalPages, p + 1))}
                                  sx={{ textTransform: 'none', fontWeight: 700 }}
                                >
                                  Next
                                </Button>
                              </Box>
                            )}
                          </Box>
                        );
                      })()
                    )
                  ) : (
                    <Box sx={{ width: '100%', overflowX: 'auto' }}>
                      <DataTable
                        columns={columns}
                        data={displayedTransactions}
                        customStyles={DASHBOARD_CUTSOM_STYLE}
                        pagination
                        paginationPerPage={10}
                        paginationRowsPerPageOptions={[10, 25, 50]}
                        highlightOnHover
                        responsive
                        noDataComponent={
                          <Typography variant="body2" sx={{ py: 4, color: '#64748b' }}>
                            No {selectedCategoryLabel.toLowerCase()} transactions recorded for this vendor.
                          </Typography>
                        }
                      />
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Box>
          )}
        </Grid>
      </Grid>

      <AdminDirectAddOnDialog
        open={addOnDialogOpen}
        onClose={() => setAddOnDialogOpen(false)}
        initialVendor={selectedVendor}
      />
      <VendorBondPackagesDialog
        open={bondDialogOpen}
        onClose={() => setBondDialogOpen(false)}
        vendor={selectedVendor}
        addons={memberAddOns}
        isLoading={isAddOnsLoading}
      />
    </Box>
  );
};

export default VendorOverview;
