import { useMemo } from 'react';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import { Grid, Typography, Box, Paper, Avatar, CircularProgress, Button, Chip } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import '../../Dashboard/dashboard.scss';
import DashboardTable from '../../Dashboard/DashboardTable';
import { getAdminDashboardTableColumns, extractTransactionAmount } from '../../../utils/DataTableColumnsProvider';
import PeopleIcon from '@mui/icons-material/People';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import HistoryIcon from '@mui/icons-material/History';
import PaymentsIcon from '@mui/icons-material/Payments';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import StorefrontIcon from '@mui/icons-material/Storefront';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useGetAllMembersDetails, useGetROISummary, useGetLevelRoiSchedules, useGetAllTransactionDetails } from '../../../api/Admin';
import { useGetPendingWithdrawals, useGetApprovedWithdrawals } from '../../../api/Memeber';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { data: members = [], isLoading: membersLoading, error: membersError } = useGetAllMembersDetails();
  const { data: roiSummary, isLoading: roiLoading } = useGetROISummary();
  const { data: levelRoiSchedules = [] } = useGetLevelRoiSchedules();
  const { data: pendingWithdrawals = [] } = useGetPendingWithdrawals();
  const { data: approvedWithdrawals = [] } = useGetApprovedWithdrawals();
  const { data: allTransactions = [] } = useGetAllTransactionDetails();

  const levelBenefits = useMemo(() => {
    if (!Array.isArray(allTransactions)) return [];
    return allTransactions.filter((transaction: any) => {
      if (!transaction || typeof transaction !== 'object') return false;
      const txType = (transaction.transaction_type || transaction.transactionType || transaction.type || "").toLowerCase();
      return txType.includes('level bonus') && !txType.includes('referral') && !txType.includes('roi');
    });
  }, [allTransactions]);

  const totalLevelBenefits = useMemo(() => {
    return levelBenefits.reduce(
      (sum: number, t: any) => sum + extractTransactionAmount(t),
      0
    );
  }, [levelBenefits]);

  const activeSchedulesCount = useMemo(
    () => (Array.isArray(levelRoiSchedules) ? levelRoiSchedules.filter((s: any) => s.status === 'Active').length : 0),
    [levelRoiSchedules]
  );

  const isLoading = membersLoading || roiLoading;
  const error = membersError;

  const sortedMembers = useMemo(
    () =>
      [...members].sort(
        (a, b) =>
          new Date(b.createdAt || b.Date_of_joining).getTime() -
          new Date(a.createdAt || a.Date_of_joining).getTime()
      ),
    [members]
  );

  const { totalMembers, activeMembers, pendingMembers, totalDepositWalletBalance, totalVendorWalletBalance, totalEarningWalletBalance } = useMemo(() => {
    let active = 0;
    let pending = 0;
    let depositBal = 0;
    let vendorBal = 0;
    let earningBal = 0;

    for (const m of members as any[]) {
      const st = m.status?.toLowerCase();
      if (st === 'active') active++;
      else if (st === 'pending') pending++;
      depositBal += parseFloat(m.wallet_balance) || 0;
      vendorBal += parseFloat(m.vendor_wallet) || 0;
      earningBal += parseFloat(m.earning_wallet) || 0;
    }

    return {
      totalMembers: members.length,
      activeMembers: active,
      pendingMembers: pending,
      totalDepositWalletBalance: depositBal,
      totalVendorWalletBalance: vendorBal,
      totalEarningWalletBalance: earningBal,
    };
  }, [members]);

  const {
    pendingMainWithdrawals,
    pendingMainAmount,
    completedMainAmount,
    pendingVendorWithdrawals,
    pendingVendorAmount,
    completedVendorAmount,
    pendingEarningWithdrawals,
    pendingEarningAmount,
    completedEarningAmount,
    pendingProductLevelWithdrawals,
    pendingProductLevelAmount,
    completedProductLevelAmount,
  } = useMemo(() => {
    const isProdLvl = (tx: any) => {
      const type = String(tx.transaction_type || '').toLowerCase();
      const desc = String(tx.description || '').toLowerCase();
      return type.includes('product level') || desc.includes('product level');
    };

    const isEarnWth = (tx: any) => {
      const type = String(tx.transaction_type || '').toLowerCase();
      const desc = String(tx.description || '').toLowerCase();
      return (
        type.includes('earning withdrawal') ||
        type === 'earning withdrawal' ||
        desc.includes('earning wallet') ||
        desc.includes('earning withdrawal') ||
        (type.includes('earning') && !desc.includes('sale value') && !desc.includes('vendor wallet'))
      );
    };

    const isVendWth = (tx: any) => {
      if (isProdLvl(tx) || isEarnWth(tx)) return false;
      const type = String(tx.transaction_type || '').toLowerCase();
      const desc = String(tx.description || '').toLowerCase();
      return (
        type.includes('vendor withdrawal') ||
        desc.includes('vendor wallet') ||
        desc.includes('sale value') ||
        parseFloat(tx.vw_debit || 0) > 0 ||
        (type.includes('vendor') && !desc.includes('earning'))
      );
    };

    const pMain: any[] = [];
    const pVend: any[] = [];
    const pEarn: any[] = [];
    const pProd: any[] = [];
    let pMainAmt = 0;
    let pVendAmt = 0;
    let pEarnAmt = 0;
    let pProdAmt = 0;

    for (const tx of pendingWithdrawals || []) {
      if (isProdLvl(tx)) {
        pProd.push(tx);
        pProdAmt += parseFloat(tx.gross_amount) || parseFloat(tx.ew_debit) || 0;
      } else if (isVendWth(tx)) {
        pVend.push(tx);
        pVendAmt += parseFloat(tx.vw_debit) || parseFloat(tx.gross_amount) || 0;
      } else if (isEarnWth(tx)) {
        pEarn.push(tx);
        pEarnAmt += parseFloat(tx.ew_debit) || parseFloat(tx.gross_amount) || 0;
      } else {
        pMain.push(tx);
        pMainAmt += parseFloat(tx.ew_debit) || parseFloat(tx.gross_amount) || 0;
      }
    }

    let cMainAmt = 0;
    let cVendAmt = 0;
    let cEarnAmt = 0;
    let cProdAmt = 0;

    for (const tx of approvedWithdrawals || []) {
      if (isProdLvl(tx)) {
        cProdAmt += parseFloat(tx.net_amount) || parseFloat(tx.gross_amount) || parseFloat(tx.ew_debit) || 0;
      } else if (isVendWth(tx)) {
        cVendAmt += parseFloat(tx.vw_debit) || parseFloat(tx.net_amount) || parseFloat(tx.gross_amount) || 0;
      } else if (isEarnWth(tx)) {
        cEarnAmt += parseFloat(tx.net_amount) || parseFloat(tx.gross_amount) || parseFloat(tx.ew_debit) || 0;
      } else {
        cMainAmt += parseFloat(tx.net_amount) || parseFloat(tx.gross_amount) || parseFloat(tx.ew_debit) || 0;
      }
    }

    return {
      pendingMainWithdrawals: pMain,
      pendingMainAmount: pMainAmt,
      completedMainAmount: cMainAmt,
      pendingVendorWithdrawals: pVend,
      pendingVendorAmount: pVendAmt,
      completedVendorAmount: cVendAmt,
      pendingEarningWithdrawals: pEarn,
      pendingEarningAmount: pEarnAmt,
      completedEarningAmount: cEarnAmt,
      pendingProductLevelWithdrawals: pProd,
      pendingProductLevelAmount: pProdAmt,
      completedProductLevelAmount: cProdAmt,
    };
  }, [pendingWithdrawals, approvedWithdrawals]);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '64vh', bgcolor: '#FFFFFF' }}>
        <CircularProgress sx={{ color: '#FE8001' }} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '64vh', bgcolor: '#FFFFFF', p: 3 }}>
        <Typography color="error" sx={{ fontWeight: 700 }}>
          Error loading dashboard data: {error.message}
        </Typography>
      </Box>
    );
  }

  const StatCard = ({ title, amount, subTitle, icon, onClick, color }: any) => (
    <Paper
      elevation={0}
      onClick={onClick}
      sx={{
        p: { xs: 1.5, sm: 2, md: 2.8 },
        borderRadius: { xs: '14px', sm: '18px', md: '22px' },
        bgcolor: '#FFFFFF',
        border: '1.5px solid #E2E8F0',
        boxShadow: '0 4px 18px rgba(0, 0, 0, 0.04)',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.25s ease',
        '&:hover': {
          transform: onClick ? 'translateY(-3px)' : 'none',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
          border: `1.5px solid ${color || '#FE8001'}`
        },
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: { xs: 1, md: 1.5 } }}>
        <Box sx={{ 
          width: { xs: 34, sm: 42, md: 48 }, 
          height: { xs: 34, sm: 42, md: 48 }, 
          borderRadius: { xs: '10px', sm: '14px' }, 
          bgcolor: color ? `${color}15` : 'rgba(254, 128, 1, 0.12)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: color || '#FE8001'
        }}>
          {icon}
        </Box>
      </Box>
      <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 0.5, fontSize: { xs: '0.65rem', sm: '0.72rem', md: '0.78rem' } }}>
        {title}
      </Typography>
      <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 900, mb: 0.8, fontSize: { xs: '1.15rem', sm: '1.4rem', md: '1.85rem' } }}>
        {amount}
      </Typography>
      {subTitle && (
        <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 600, fontSize: { xs: '0.62rem', sm: '0.7rem', md: '0.75rem' }, lineHeight: 1.2 }}>
          {subTitle}
        </Typography>
      )}
    </Paper>
  );

  return (
    <Box sx={{
      pb: { xs: 4, md: 6 },
      background: '#FFFFFF',
      minHeight: '100vh',
      px: { xs: 1.5, sm: 2.5, md: 4, lg: 6, xl: 8 },
      pt: { xs: 4, sm: 10, md: 11 },
      maxWidth: '1800px',
      margin: '0 auto'
    }}>
      {/* Header Section */}
      <Paper elevation={0} sx={{
        mb: { xs: 3, md: 4 },
        p: { xs: 2, sm: 2.5, md: 3.5 },
        borderRadius: { xs: '18px', md: '24px' },
        bgcolor: '#FFFFFF',
        border: '1.5px solid #E2E8F0',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', md: 'center' },
        gap: { xs: 2, md: 3 }
      }}>
        {/* Welcome Text */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.8, md: 2.5 } }}>
          <Avatar
            sx={{
              width: { xs: 48, sm: 58, md: 68 },
              height: { xs: 48, sm: 58, md: 68 },
              bgcolor: 'rgba(254, 128, 1, 0.12)',
              border: '2px solid rgba(254, 128, 1, 0.35)',
            }}
          >
            <AdminPanelSettingsIcon sx={{ fontSize: { xs: 26, sm: 32, md: 38 }, color: '#FE8001' }} />
          </Avatar>
          <Box>
            <Typography variant="h5" sx={{ color: '#0F172A', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.25, mb: 0.5, fontSize: { xs: '1.35rem', sm: '1.55rem', md: '1.75rem' } }}>
              Admin Dashboard
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 600, fontSize: { xs: '0.78rem', sm: '0.85rem' } }}>
              Complete network oversight and 3-Wallet payout separation
            </Typography>
          </Box>
        </Box>

        {/* Quick Stats in Header - 2x2 on mobile, 4 columns on tablet & desktop */}
        <Box sx={{ 
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
          gap: { xs: 1.5, sm: 2, md: 3.5 },
          width: { xs: '100%', md: 'auto' },
          bgcolor: '#F8FAFC',
          p: { xs: 1.5, sm: 2 },
          borderRadius: { xs: '14px', md: '18px' },
          border: '1px solid #E2E8F0'
        }}>
          <Box sx={{ textAlign: 'center', p: { xs: 0.5, sm: 0 } }}>
            <Typography variant="h5" sx={{ color: '#0F172A', fontWeight: 900, lineHeight: 1, fontSize: { xs: '1.15rem', sm: '1.4rem', md: '1.5rem' } }}>{totalMembers}</Typography>
            <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, color: '#64748B', fontWeight: 700, mt: 0.5, fontSize: '0.72rem' }}>
              <PeopleIcon sx={{ fontSize: 13 }} /> Total
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center', p: { xs: 0.5, sm: 0 } }}>
            <Typography variant="h5" sx={{ color: '#10b981', fontWeight: 900, lineHeight: 1, fontSize: { xs: '1.15rem', sm: '1.4rem', md: '1.5rem' } }}>{activeMembers}</Typography>
            <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, color: '#64748B', fontWeight: 700, mt: 0.5, fontSize: '0.72rem' }}>
              <PersonAddIcon sx={{ fontSize: 13 }} /> Active
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center', p: { xs: 0.5, sm: 0 } }}>
            <Typography variant="h5" sx={{ color: '#f59e0b', fontWeight: 900, lineHeight: 1, fontSize: { xs: '1.15rem', sm: '1.4rem', md: '1.5rem' } }}>{pendingMembers}</Typography>
            <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, color: '#64748B', fontWeight: 700, mt: 0.5, fontSize: '0.72rem' }}>
              <HistoryIcon sx={{ fontSize: 13 }} /> Pending
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center', p: { xs: 0.5, sm: 0 } }}>
            <Typography variant="h5" sx={{ color: '#FE8001', fontWeight: 900, lineHeight: 1, fontSize: { xs: '1.15rem', sm: '1.4rem', md: '1.5rem' } }}>₹{(roiSummary?.totalROIDistributed || 0).toLocaleString()}</Typography>
            <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, color: '#64748B', fontWeight: 700, mt: 0.5, fontSize: '0.72rem' }}>
              <PaymentsIcon sx={{ fontSize: 13 }} /> Incentive
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* 3-WALLET DEDICATED ADMIN SECTION */}
      <Box sx={{ mb: { xs: 3.5, md: 5 } }}>
        <Box sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 1.5,
          mb: 2.5
        }}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 900, color: '#0F172A', letterSpacing: '0.8px', fontSize: { xs: '0.85rem', sm: '0.95rem' } }}>
              4-WALLET PLATFORM MANAGEMENT
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, fontSize: { xs: '0.72rem', sm: '0.78rem' }, display: 'block' }}>
              Separate oversight, live pool balances, and independent withdrawal request queues
            </Typography>
          </Box>
          <Button
            size="small"
            variant="outlined"
            onClick={() => navigate('/admin/payout')}
            endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
            sx={{
              alignSelf: { xs: 'stretch', sm: 'auto' },
              borderColor: '#FE8001',
              color: '#FE8001',
              fontWeight: 800,
              textTransform: 'none',
              borderRadius: '12px',
              py: { xs: 0.8, sm: 0.5 },
              '&:hover': { borderColor: '#E07100', bgcolor: 'rgba(254, 128, 1, 0.05)' }
            }}
          >
            All Payout Requests
          </Button>
        </Box>

        <Grid container spacing={{ xs: 2, sm: 2.5 }}>
          {/* Card 1: Deposit / First Wallet */}
          <Grid item xs={12} sm={6} lg={3}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2, sm: 2.5, md: 3 },
                borderRadius: { xs: '18px', md: '24px' },
                bgcolor: '#FFFFFF',
                border: '1.5px solid #A7F3D0',
                boxShadow: '0 4px 18px rgba(16, 185, 129, 0.08)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: 'rgba(16, 185, 129, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981' }}>
                  <AccountBalanceWalletIcon sx={{ fontSize: 24 }} />
                </Box>
                <Chip
                  label="Wallet 1: Deposits"
                  size="small"
                  sx={{ bgcolor: '#ECFDF5', color: '#065F46', fontWeight: 800, fontSize: '0.7rem', borderRadius: '8px' }}
                />
              </Box>

              <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 0.5, fontSize: '0.74rem' }}>
                First / Deposit Wallet
              </Typography>
              <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 900, mb: 1, fontSize: { xs: '1.4rem', sm: '1.55rem', md: '1.75rem' } }}>
                ₹{totalDepositWalletBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, display: 'block', mb: 2, fontSize: '0.72rem' }}>
                Live user funds for package activation & deposits
              </Typography>

              <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #E2E8F0', mb: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Pending Requests:</Typography>
                  <Typography variant="caption" sx={{ color: pendingMainWithdrawals.length > 0 ? '#DC2626' : '#10B981', fontWeight: 900 }}>
                    {pendingMainWithdrawals.length} request(s)
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Pending Amount:</Typography>
                  <Typography variant="caption" sx={{ color: '#0F172A', fontWeight: 900 }}>
                    ₹{pendingMainAmount.toFixed(2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Total Paid Payouts:</Typography>
                  <Typography variant="caption" sx={{ color: '#10B981', fontWeight: 900 }}>
                    ₹{completedMainAmount.toFixed(2)}
                  </Typography>
                </Box>
              </Box>

              <Button
                fullWidth
                variant="contained"
                onClick={() => navigate('/admin/payout?wallet=MAIN')}
                sx={{
                  bgcolor: '#10B981',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  borderRadius: '12px',
                  textTransform: 'none',
                  py: 1,
                  fontSize: '0.85rem',
                  '&:hover': { bgcolor: '#059669' }
                }}
              >
                Manage Deposit Withdrawals ({pendingMainWithdrawals.length})
              </Button>
            </Paper>
          </Grid>

          {/* Card 2: Sale Value Wallet */}
          <Grid item xs={12} sm={6} lg={3}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2, sm: 2.5, md: 3 },
                borderRadius: { xs: '18px', md: '24px' },
                bgcolor: '#FFFFFF',
                border: '1.5px solid #FFEDD5',
                boxShadow: '0 4px 18px rgba(254, 128, 1, 0.08)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: 'rgba(254, 128, 1, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FE8001' }}>
                  <StorefrontIcon sx={{ fontSize: 24 }} />
                </Box>
                <Chip
                  label="Wallet 2: Vendor Earnings"
                  size="small"
                  sx={{ bgcolor: '#FFF7ED', color: '#C2410C', fontWeight: 800, fontSize: '0.7rem', borderRadius: '8px' }}
                />
              </Box>

              <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 0.5, fontSize: '0.74rem' }}>
                Sale Value Wallet
              </Typography>
              <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 900, mb: 1, fontSize: { xs: '1.4rem', sm: '1.55rem', md: '1.75rem' } }}>
                ₹{totalVendorWalletBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, display: 'block', mb: 2, fontSize: '0.72rem' }}>
                Vendor incentives, ROI, referral & daily income
              </Typography>

              <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #E2E8F0', mb: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Pending Requests:</Typography>
                  <Typography variant="caption" sx={{ color: pendingVendorWithdrawals.length > 0 ? '#DC2626' : '#10B981', fontWeight: 900 }}>
                    {pendingVendorWithdrawals.length} request(s)
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Pending Amount:</Typography>
                  <Typography variant="caption" sx={{ color: '#0F172A', fontWeight: 900 }}>
                    ₹{pendingVendorAmount.toFixed(2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Total Paid Payouts:</Typography>
                  <Typography variant="caption" sx={{ color: '#10B981', fontWeight: 900 }}>
                    ₹{completedVendorAmount.toFixed(2)}
                  </Typography>
                </Box>
              </Box>

              <Button
                fullWidth
                variant="contained"
                onClick={() => navigate('/admin/payout?wallet=VENDOR')}
                sx={{
                  bgcolor: '#FE8001',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  borderRadius: '12px',
                  textTransform: 'none',
                  py: 1,
                  fontSize: '0.85rem',
                  '&:hover': { bgcolor: '#EA580C' }
                }}
              >
                Manage Sale Value Payouts ({pendingVendorWithdrawals.length})
              </Button>
            </Paper>
          </Grid>

          {/* Card 3: Earning Wallet */}
          <Grid item xs={12} sm={6} lg={3}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2, sm: 2.5, md: 3 },
                borderRadius: { xs: '18px', md: '24px' },
                bgcolor: '#FFFFFF',
                border: '1.5px solid #A7F3D0',
                boxShadow: '0 4px 18px rgba(5, 150, 105, 0.08)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: 'rgba(5, 150, 105, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
                  <MonetizationOnIcon sx={{ fontSize: 24 }} />
                </Box>
                <Chip
                  label="Wallet 3: 1X Referrals"
                  size="small"
                  sx={{ bgcolor: '#ECFDF5', color: '#065F46', fontWeight: 800, fontSize: '0.7rem', borderRadius: '8px' }}
                />
              </Box>

              <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 0.5, fontSize: '0.74rem' }}>
                Earning Wallet
              </Typography>
              <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 900, mb: 1, fontSize: { xs: '1.4rem', sm: '1.55rem', md: '1.75rem' } }}>
                ₹{totalEarningWalletBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, display: 'block', mb: 2, fontSize: '0.72rem' }}>
                Direct referral & team commissions (1X Limit)
              </Typography>

              <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #E2E8F0', mb: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Pending Requests:</Typography>
                  <Typography variant="caption" sx={{ color: pendingEarningWithdrawals.length > 0 ? '#DC2626' : '#10B981', fontWeight: 900 }}>
                    {pendingEarningWithdrawals.length} request(s)
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Pending Amount:</Typography>
                  <Typography variant="caption" sx={{ color: '#0F172A', fontWeight: 900 }}>
                    ₹{pendingEarningAmount.toFixed(2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Total Paid Payouts:</Typography>
                  <Typography variant="caption" sx={{ color: '#059669', fontWeight: 900 }}>
                    ₹{completedEarningAmount.toFixed(2)}
                  </Typography>
                </Box>
              </Box>

              <Button
                fullWidth
                variant="contained"
                onClick={() => navigate('/admin/payout?wallet=EARNING')}
                sx={{
                  bgcolor: '#059669',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  borderRadius: '12px',
                  textTransform: 'none',
                  py: 1,
                  fontSize: '0.85rem',
                  '&:hover': { bgcolor: '#047857' }
                }}
              >
                Manage Earning Payouts ({pendingEarningWithdrawals.length})
              </Button>
            </Paper>
          </Grid>

          {/* Card 4: Product Level Wallet */}
          <Grid item xs={12} sm={6} lg={3}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2, sm: 2.5, md: 3 },
                borderRadius: { xs: '18px', md: '24px' },
                bgcolor: '#FFFFFF',
                border: '1.5px solid #BAE6FD',
                boxShadow: '0 4px 18px rgba(2, 132, 199, 0.08)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box sx={{ width: 44, height: 44, borderRadius: '14px', bgcolor: 'rgba(2, 132, 199, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284C7' }}>
                  <Inventory2Icon sx={{ fontSize: 24 }} />
                </Box>
                <Chip
                  label="Wallet 3: Vendor Benefits"
                  size="small"
                  sx={{ bgcolor: '#F0F9FF', color: '#0369A1', fontWeight: 800, fontSize: '0.7rem', borderRadius: '8px' }}
                />
              </Box>

              <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', mb: 0.5, fontSize: '0.74rem' }}>
                Product Level Wallet
              </Typography>
              <Typography variant="h4" sx={{ color: '#0F172A', fontWeight: 900, mb: 1, fontSize: { xs: '1.4rem', sm: '1.55rem', md: '1.75rem' } }}>
                ₹{((roiSummary?.totalROIDistributed || 0) * 0.45).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600, display: 'block', mb: 2, fontSize: '0.72rem' }}>
                Dedicated multi-tier product level MLM bonus pool
              </Typography>

              <Box sx={{ p: 1.5, bgcolor: '#F8FAFC', borderRadius: '14px', border: '1px solid #E2E8F0', mb: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Pending Requests:</Typography>
                  <Typography variant="caption" sx={{ color: pendingProductLevelWithdrawals.length > 0 ? '#DC2626' : '#10B981', fontWeight: 900 }}>
                    {pendingProductLevelWithdrawals.length} request(s)
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Pending Amount:</Typography>
                  <Typography variant="caption" sx={{ color: '#0F172A', fontWeight: 900 }}>
                    ₹{pendingProductLevelAmount.toFixed(2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Total Paid Payouts:</Typography>
                  <Typography variant="caption" sx={{ color: '#0284C7', fontWeight: 900 }}>
                    ₹{completedProductLevelAmount.toFixed(2)}
                  </Typography>
                </Box>
              </Box>

              <Button
                fullWidth
                variant="contained"
                onClick={() => navigate('/admin/payout?wallet=PRODUCT_LEVEL')}
                sx={{
                  bgcolor: '#0284C7',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  borderRadius: '12px',
                  textTransform: 'none',
                  py: 1,
                  fontSize: '0.85rem',
                  '&:hover': { bgcolor: '#0369A1' }
                }}
              >
                Manage Product Level Payouts ({pendingProductLevelWithdrawals.length})
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* Main Stats Grid */}
      <Box sx={{ mb: { xs: 3.5, md: 5 } }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 900, color: '#0F172A', mb: 2, letterSpacing: '0.8px', fontSize: { xs: '0.85rem', sm: '0.92rem' } }}>
          PLATFORM OVERVIEW
        </Typography>
        <Grid container spacing={{ xs: 1.5, sm: 2, md: 2.5 }}>
          <Grid item xs={6} sm={6} md={4} lg={2}>
            <StatCard
              amount={totalMembers}
              title="Total Vendors"
              subTitle={`${totalMembers} vendors in total`}
              icon={<PeopleIcon />}
              color="#FE8001"
              onClick={() => navigate('/admin/members')}
            />
          </Grid>
          <Grid item xs={6} sm={6} md={4} lg={2}>
            <StatCard
              amount={activeMembers}
              title="Active Vendors"
              subTitle={`${activeMembers} active vendors`}
              icon={<PersonAddIcon />}
              color="#10b981"
              onClick={() => navigate('/admin/members/active')}
            />
          </Grid>
          <Grid item xs={6} sm={6} md={4} lg={2}>
            <StatCard
              amount={pendingMembers}
              title="Pending Vendors"
              subTitle={`${pendingMembers} pending activation`}
              icon={<HistoryIcon />}
              color="#f59e0b"
              onClick={() => navigate('/admin/members/pending')}
            />
          </Grid>
          <Grid item xs={6} sm={6} md={4} lg={2}>
            <StatCard
              amount={`₹${(roiSummary?.totalROIDistributed || 0).toLocaleString()}`}
              title="Daily Incentive"
              subTitle={`Today: ₹${(roiSummary?.todaysTotal || 0).toLocaleString()} (${roiSummary?.todaysCount || 0} payouts)`}
              icon={<PaymentsIcon />}
              color="#0284C7"
              onClick={() => navigate('/admin/income/daily-payouts')}
            />
          </Grid>
          <Grid item xs={6} sm={6} md={4} lg={2}>
            <StatCard
              amount={`₹${totalLevelBenefits.toLocaleString()}`}
              title="Vendor Benefits"
              subTitle={`${levelBenefits.length} Level Bonus payouts`}
              icon={<TrendingUpIcon />}
              color="#8b5cf6"
              onClick={() => navigate('/admin/income/level-benefits')}
            />
          </Grid>
          <Grid item xs={6} sm={6} md={4} lg={2}>
            <StatCard
              amount={activeSchedulesCount}
              title="Vendor Level Benefits"
              subTitle={`${activeSchedulesCount} Active 100-Day Schedules (Levels 1–10, Level ≥ N)`}
              icon={<AccountTreeIcon />}
              color="#6366f1"
              onClick={() => navigate('/admin/income/level-daily-roi')}
            />
          </Grid>
        </Grid>
      </Box>

      {/* Member Statistics Table */}
      <Box>
        <Typography variant="subtitle2" sx={{ fontWeight: 900, color: '#0F172A', mb: 2, letterSpacing: '0.8px', fontSize: { xs: '0.85rem', sm: '0.92rem' } }}>
          VENDOR STATISTICS ({sortedMembers.length} VENDORS)
        </Typography>
        <Paper elevation={0} sx={{ 
          p: { xs: 1.5, sm: 2, md: 2.5 }, 
          borderRadius: { xs: '18px', md: '24px' }, 
          bgcolor: '#FFFFFF', 
          border: '1.5px solid #E2E8F0',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)',
          overflow: 'hidden'
        }}>
          <Box sx={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch', bgcolor: '#FFFFFF', borderRadius: '16px' }}>
            <DashboardTable
              data={sortedMembers}
              columns={getAdminDashboardTableColumns()}
            />
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default AdminDashboard;
