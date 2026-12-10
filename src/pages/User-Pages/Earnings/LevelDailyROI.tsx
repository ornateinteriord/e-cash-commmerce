import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  Typography,
  CircularProgress,
  Grid,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Chip,
  LinearProgress,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import DataTable from 'react-data-table-component';
import { DASHBOARD_CUTSOM_STYLE, extractTransactionAmount, formatVendorDescription, formatVendorCode, formatSourceVendorNameAndCode } from '../../../utils/DataTableColumnsProvider';
import { getFormattedDate } from '../../../utils/common';
import { useGetTransactionDetails, useGetMemberLevelRoiSchedules } from '../../../api/Memeber';
import TokenService from '../../../api/token/tokenService';

const getLevelBadgeStyles = (level: number) => {
  switch (level) {
    case 1:
      return { bgcolor: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' };
    case 2:
      return { bgcolor: '#fef3c7', color: '#b45309', border: '1px solid #fde68a' };
    case 3:
      return { bgcolor: '#ede9fe', color: '#6d28d9', border: '1px solid #ddd6fe' };
    case 4:
      return { bgcolor: '#fce7f3', color: '#be185d', border: '1px solid #fbcfe8' };
    case 5:
      return { bgcolor: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' };
    case 6:
      return { bgcolor: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3' };
    case 7:
    default:
      return { bgcolor: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' };
  }
};

const LevelDailyROI = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'transactions' | 'schedules'>('transactions');
  const [levelRoiPage, setLevelRoiPage] = useState(1);

  const memberId =
    TokenService.getMemberId() ||
    TokenService.getUserId() ||
    localStorage.getItem('memberId') ||
    '';

  const { data: transactionsData, isLoading: isTxLoading, isError: isTxError } = useGetTransactionDetails();
  const { data: schedulesData, isLoading: isSchLoading, isError: isSchError } = useGetMemberLevelRoiSchedules(memberId);

  const transactions = Array.isArray(transactionsData?.data)
    ? transactionsData.data
    : Array.isArray(transactionsData)
    ? transactionsData
    : [];

  // Filter for Vendor Level Benefits transactions
  const levelRoiTxs: any[] = transactions.filter((tx: any) => {
    if (!tx || typeof tx !== 'object') return false;
    const txType = (tx.transaction_type || '').toLowerCase();
    const desc = (tx.description || '').toLowerCase();
    const benefit = (tx.benefit_type || '').toLowerCase();
    return (
      txType === 'level daily roi' ||
      txType === 'roi level benefit' ||
      txType.includes('vendor level benefit') ||
      desc.includes('level daily roi') ||
      desc.includes('vendor level benefit') ||
      (desc.includes('vendor benefits') && (desc.includes('/day') || desc.includes('/100') || desc.includes('/50') || desc.includes('day '))) ||
      benefit === 'level roi' ||
      benefit === 'vendor level benefits'
    );
  });

  const schedules: any[] = Array.isArray(schedulesData) ? schedulesData : [];

  // Detailed Level ROI Earnings & Pending Schedule summary (matching Admin Vendor Overview)
  const levelRoiSummary = useMemo(() => {
    let totalReceived = 0;
    let totalPending = 0;
    let activeDailyTotal = 0;
    let activeCount = 0;
    let completedCount = 0;
    let maxRemainingDays = 0;

    const normalized = schedules
      .map((s: any) => {
        const targetDays = Number(s.target_days) || 100;
        const paidDays = Number(s.payout_count) || 0;
        const remainingDays = Math.max(0, targetDays - paidDays);
        const dailyAmt = Number(s.daily_amount) || 0;
        const totalAmt = Number(s.total_amount) || Math.round(dailyAmt * targetDays * 100) / 100;
        const paidAmt = Number(s.total_paid) > 0 ? Number(s.total_paid) : Math.round(dailyAmt * paidDays * 100) / 100;
        const pendingAmt = Math.max(0, Math.round((totalAmt - paidAmt) * 100) / 100);
        const progressPct = targetDays > 0 ? Math.min(100, Math.round((paidDays / targetDays) * 100)) : 0;

        const fromName = String(s.from_member_name || 'Vendor').trim();
        const fromCode = String(s.from_member_code || s.from_member_id || '-').trim();
        const isCompleted = String(s.status || '').toLowerCase() === 'completed' || remainingDays === 0;

        if (isCompleted) {
          completedCount++;
        } else {
          activeCount++;
          activeDailyTotal += dailyAmt;
          if (remainingDays > maxRemainingDays) maxRemainingDays = remainingDays;
        }

        totalReceived += paidAmt;
        totalPending += pendingAmt;

        return {
          ...s,
          _idKey: s.schedule_id || s._id || `${s.from_member_id}-${s.level}`,
          fromName,
          fromCode,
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
      schedules: normalized,
      totalReceived: Math.round(totalReceived * 100) / 100,
      totalPending: Math.round(totalPending * 100) / 100,
      activeDailyTotal: Math.round(activeDailyTotal * 100) / 100,
      activeCount,
      completedCount,
      maxRemainingDays,
    };
  }, [schedules]);

  // Filtered transactions
  const filteredTxs = levelRoiTxs.filter((tx: any) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (tx.description && tx.description.toLowerCase().includes(q)) ||
      (tx.related_member_id && tx.related_member_id.toLowerCase().includes(q)) ||
      (tx.related_member_name && tx.related_member_name.toLowerCase().includes(q)) ||
      (tx.related_member_code && tx.related_member_code.toLowerCase().includes(q)) ||
      (tx.level && tx.level.toString().includes(q)) ||
      (tx.transaction_id && tx.transaction_id.toLowerCase().includes(q))
    );
  });

  // Filtered schedules
  const filteredSchedules = schedules.filter((s: any) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (s.from_member_id && s.from_member_id.toLowerCase().includes(q)) ||
      (s.from_member_name && s.from_member_name.toLowerCase().includes(q)) ||
      (s.from_member_code && s.from_member_code.toLowerCase().includes(q)) ||
      (s.level && s.level.toString().includes(q))
    );
  });

  const transactionColumns = [
    {
      name: 'Date',
      selector: (row: any) => getFormattedDate(row.transaction_date || row.createdAt),
      sortable: true,
      width: '120px',
    },
    {
      name: 'Level',
      cell: (row: any) => (
        <Chip
          label={`Level ${row.level || 1}`}
          size="small"
          sx={{
            fontWeight: 800,
            ...getLevelBadgeStyles(row.level || 1),
          }}
        />
      ),
      sortable: true,
      width: '110px',
    },
    {
      name: 'Vendor Name (ID)',
      selector: (row: any) => formatSourceVendorNameAndCode(row),
      sortable: true,
      minWidth: '185px',
      wrap: true,
      cell: (row: any) => (
        <Typography sx={{ fontWeight: 700, color: '#0284c7', fontSize: '0.84rem' }}>
          {formatSourceVendorNameAndCode(row)}
        </Typography>
      ),
    },
    {
      name: 'Description',
      selector: (row: any) => formatVendorDescription(row.description),
      sortable: true,
      grow: 2,
    },
    {
      name: 'Amount (₹)',
      selector: (row: any) => extractTransactionAmount(row),
      cell: (row: any) => (
        <Typography sx={{ fontWeight: 800, color: '#059669' }}>
          +₹{extractTransactionAmount(row).toFixed(2)}
        </Typography>
      ),
      sortable: true,
      width: '130px',
    },
    {
      name: 'Status',
      cell: (row: any) => (
        <Chip
          label={row.status || 'Completed'}
          size="small"
          color="success"
          variant="outlined"
          sx={{ fontWeight: 700 }}
        />
      ),
      width: '110px',
    },
  ];

  const scheduleColumns = [
    {
      name: 'Tier / Level',
      cell: (row: any) => (
        <Chip
          label={`Level ${row.level} (${row.total_percentage}%)`}
          size="small"
          sx={{ fontWeight: 800, bgcolor: '#e0e7ff', color: '#4338ca' }}
        />
      ),
      width: '130px',
      sortable: true,
    },
    {
      name: 'Vendor Name (ID)',
      selector: (row: any) => `${row.from_member_name || '-'} (${row.from_member_code || formatVendorCode(row.from_member_id)})`,
      sortable: true,
      minWidth: '185px',
      wrap: true,
      cell: (row: any) => (
        <Typography sx={{ fontWeight: 700, color: '#0284c7', fontSize: '0.84rem' }}>
          {row.from_member_name || '-'} ({row.from_member_code || formatVendorCode(row.from_member_id)})
        </Typography>
      ),
    },
    {
      name: 'Downline Package',
      selector: (row: any) => row.package_amount,
      format: (row: any) => `₹${parseFloat(row.package_amount || 0).toLocaleString()}`,
      sortable: true,
      width: '140px',
    },
    {
      name: 'Daily Earning',
      cell: (row: any) => (
        <Typography sx={{ fontWeight: 800, color: '#2563eb' }}>
          ₹{parseFloat(row.daily_amount || 0).toFixed(2)} / day
        </Typography>
      ),
      sortable: true,
      width: '130px',
    },
    {
      name: '100-Day Progress',
      cell: (row: any) => {
        const count = row.payout_count || 0;
        const target = row.target_days || 100;
        const percent = Math.min(100, Math.round((count / target) * 100));
        return (
          <Box sx={{ width: '100%', pr: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography sx={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>
                Day {count} / {target}
              </Typography>
              <Typography sx={{ fontSize: '11px', fontWeight: 800, color: '#2563eb' }}>
                {percent}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={percent}
              sx={{
                height: 6,
                borderRadius: 3,
                bgcolor: '#e2e8f0',
                '& .MuiLinearProgress-bar': {
                  bgcolor: percent >= 100 ? '#10b981' : '#3b82f6',
                  borderRadius: 3,
                },
              }}
            />
          </Box>
        );
      },
      minWidth: '160px',
    },
    {
      name: 'Total Received / Target',
      cell: (row: any) => (
        <Box>
          <Typography sx={{ fontWeight: 800, color: '#059669', fontSize: '0.85rem' }}>
            ₹{parseFloat(row.total_paid || 0).toLocaleString()}
          </Typography>
          <Typography sx={{ fontSize: '11px', color: '#94a3b8' }}>
            of ₹{parseFloat(row.total_amount || 0).toLocaleString()}
          </Typography>
        </Box>
      ),
      sortable: true,
      width: '150px',
    },
    {
      name: 'Status',
      cell: (row: any) => (
        <Chip
          label={row.status || 'Active'}
          size="small"
          color={row.status === 'Completed' ? 'success' : 'primary'}
          sx={{ fontWeight: 800 }}
        />
      ),
      width: '110px',
    },
  ];

  if (isTxLoading || isSchLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{
      p: { xs: 1.5, sm: 2.5, md: 3 },
      mt: { xs: 4, md: 5 },
      maxWidth: '1600px',
      mx: 'auto',
      width: '100%',
      boxSizing: 'border-box'
    }}>
      {/* Header */}
      <Box sx={{ mb: { xs: 2, sm: 3 } }}>
        <Typography sx={{
          fontWeight: 900,
          color: '#1e293b',
          fontSize: { xs: '1.55rem', sm: '1.6rem', md: '1.9rem' },
          lineHeight: 1.2
        }}>
          Vendor Level Benefits (100 Days)
        </Typography>
        <Typography sx={{
          color: '#64748b',
          mt: 0.5,
          fontSize: { xs: '0.78rem', sm: '0.88rem' }
        }}>
          Multi-level daily revenue share distributed across 10 upline tiers for 100 days (Levels 1 to 10, Level Matching: Level ≥ N)
        </Typography>
      </Box>

      {/* Level ROI Earnings & Pending Schedule (matching Admin Vendor Overview) */}
      <Card
        elevation={0}
        sx={{
          mb: { xs: 2.5, sm: 3 },
          borderRadius: { xs: '18px', sm: '22px' },
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
        }}
      >
        <CardContent sx={{ p: { xs: 1.75, sm: 2.5, md: 3 } }}>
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
                Level ROI Earnings &amp; Pending Schedule ({levelRoiSummary.schedules.length})
              </Typography>
              {isSchLoading && <CircularProgress size={15} sx={{ ml: 0.5 }} />}
            </Box>

            {levelRoiSummary.schedules.length > 0 && (
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                <Chip
                  size="small"
                  label={`${levelRoiSummary.activeCount} Active`}
                  sx={{ bgcolor: '#dbeafe', color: '#1d4ed8', fontWeight: 700, fontSize: '0.72rem' }}
                />
                <Chip
                  size="small"
                  label={`${levelRoiSummary.completedCount} Completed`}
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
                  ₹{levelRoiSummary.totalReceived.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#fff7ed', border: '1px solid #fed7aa' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#9a3412', display: 'block', fontSize: { xs: '0.68rem', sm: '0.72rem' } }}>
                  PENDING LEVEL ROI
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#ea580c', mt: 0.35, fontSize: { xs: '1rem', sm: '1.2rem' } }}>
                  ₹{levelRoiSummary.totalPending.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#1d4ed8', display: 'block', fontSize: { xs: '0.68rem', sm: '0.72rem' } }}>
                  DAILY LEVEL ROI
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e40af', mt: 0.35, fontSize: { xs: '1rem', sm: '1.2rem' } }}>
                  ₹{levelRoiSummary.activeDailyTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/day
                </Typography>
              </Box>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Box sx={{ p: { xs: 1.2, sm: 1.5 }, borderRadius: '12px', bgcolor: '#faf5ff', border: '1px solid #e9d5ff' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#6b21a8', display: 'block', fontSize: { xs: '0.68rem', sm: '0.72rem' } }}>
                  MAX PENDING DAYS
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#7e22ce', mt: 0.35, fontSize: { xs: '1rem', sm: '1.2rem' } }}>
                  {levelRoiSummary.schedules.length === 0
                    ? '0 Days'
                    : levelRoiSummary.maxRemainingDays > 0
                    ? `${levelRoiSummary.maxRemainingDays} Days`
                    : 'All Completed'}
                </Typography>
              </Box>
            </Grid>
          </Grid>

          {levelRoiSummary.schedules.length === 0 ? (
            <Typography variant="body2" sx={{ color: '#94a3b8', fontStyle: 'italic' }}>
              No Level ROI schedules found yet.
            </Typography>
          ) : (
            (() => {
              const pageSize = 10;
              const totalItems = levelRoiSummary.schedules.length;
              const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
              const safePage = Math.min(levelRoiPage, totalPages);
              const startIdx = (safePage - 1) * pageSize;
              const paginatedSchedules = levelRoiSummary.schedules.slice(startIdx, startIdx + pageSize);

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

      {/* Main Content Container */}
      <Card elevation={0} sx={{
        borderRadius: { xs: '18px', sm: '22px' },
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
        overflow: 'hidden'
      }}>
        <CardContent sx={{ p: { xs: 1.5, sm: 2.5, md: 3 } }}>
          {/* Controls Bar: Responsive Tabs + Search */}
          <Box sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'stretch', sm: 'center' },
            gap: 1.5,
            mb: 2.5
          }}>
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_, val) => {
                if (val) {
                  setViewMode(val);
                }
              }}
              size="small"
              sx={{
                bgcolor: '#f1f5f9',
                p: '3px',
                borderRadius: '12px',
                width: { xs: '100%', sm: 'auto' },
                display: 'flex',
                '& .MuiToggleButton-root': {
                  flex: { xs: 1, sm: 'none' },
                  border: 'none',
                  borderRadius: '9px',
                  px: { xs: 1.2, sm: 2 },
                  py: 0.85,
                  fontWeight: 700,
                  fontSize: { xs: '0.74rem', sm: '0.82rem' },
                  textTransform: 'none',
                  color: '#64748b',
                  whiteSpace: 'nowrap',
                  '&.Mui-selected': {
                    bgcolor: '#ffffff',
                    color: '#0f172a',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
                  },
                },
              }}
            >
              <ToggleButton value="transactions">
                {isMobile ? `Payouts (${filteredTxs.length})` : `Daily Payout Transactions (${filteredTxs.length})`}
              </ToggleButton>
              <ToggleButton value="schedules">
                {isMobile ? `Schedules (${filteredSchedules.length})` : `My 100-Day Active Schedules (${filteredSchedules.length})`}
              </ToggleButton>
            </ToggleButtonGroup>

            <TextField
              size="small"
              placeholder={viewMode === 'transactions' ? "Search member, level, tx..." : "Search investor, level..."}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              sx={{
                width: { xs: '100%', sm: 260 },
                '& .MuiOutlinedInput-root': {
                  borderRadius: '11px',
                  bgcolor: '#ffffff',
                  fontSize: '0.85rem'
                },
              }}
            />
          </Box>

          {/* Unified DataTable View (Responsive Horizontal Scroll on All Screens) */}
          <Box sx={{ overflowX: 'auto', width: '100%', WebkitOverflowScrolling: 'touch' }}>
            <DataTable
              columns={viewMode === 'transactions' ? transactionColumns : scheduleColumns}
              data={viewMode === 'transactions' ? filteredTxs : filteredSchedules}
              customStyles={DASHBOARD_CUTSOM_STYLE}
              pagination
              paginationPerPage={isMobile ? 10 : 15}
              paginationRowsPerPageOptions={[10, 15, 25, 50]}
              responsive
              highlightOnHover
              noDataComponent={
                <Box sx={{ p: 4, textAlign: 'center', color: '#64748b' }}>
                  {isTxError || isSchError ? 'Error loading data' : 'No Vendor Level Benefits records found'}
                </Box>
              }
            />
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default LevelDailyROI;
