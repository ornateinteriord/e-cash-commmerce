import { Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Tab, Tabs, TextField, Typography, Chip, Stack, useMediaQuery, useTheme } from '@mui/material';
import { useState, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import "./Payout.scss";
import DataTable from "react-data-table-component";
import { DASHBOARD_CUTSOM_STYLE, formatVendorNameAndCode, getProccessedColumns, getRequestColumns } from '../../../utils/DataTableColumnsProvider';
import { useApproveWithdrawal, useGetApprovedWithdrawals, useGetPendingWithdrawals } from '../../../api/Memeber';
import { useGetCombinedPayouts, useProcessCombinedPayout } from '../../../api/Admin';
import { getFormattedDate } from '../../../utils/common';
import CombinedPayoutDialog from './CombinedPayoutDialog';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import StorefrontIcon from '@mui/icons-material/Storefront';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import AppsIcon from '@mui/icons-material/Apps';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import CallSplitIcon from '@mui/icons-material/CallSplit';

export type WalletFilterType = 'ALL' | 'MAIN' | 'VENDOR' | 'EARNING' | 'PRODUCT_LEVEL';

interface PayoutTableProps {
  data: any[];
  columns: any;
  tabTitle: any;
  loading?: boolean;
  walletFilter: WalletFilterType;
  setWalletFilter: (val: WalletFilterType) => void;
  walletCounts: {
    all: number;
    main: number;
    vendor: number;
    earning: number;
    productLevel: number;
  };
}

const isProductLevelWithdrawal = (tx: any): boolean => {
  const type = String(tx.transaction_type || '').toLowerCase();
  const desc = String(tx.description || '').toLowerCase();
  return type.includes('product level') || desc.includes('product level');
};

const isEarningWithdrawal = (tx: any): boolean => {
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

const isVendorWithdrawal = (tx: any): boolean => {
  if (isProductLevelWithdrawal(tx) || isEarningWithdrawal(tx)) return false;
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

const isMainWalletWithdrawal = (tx: any): boolean => {
  return !isVendorWithdrawal(tx) && !isEarningWithdrawal(tx) && !isProductLevelWithdrawal(tx);
};

const Payout = () => {
  const location = useLocation();
  const [value, setValue] = useState(0);
  const [combinedDialogOpen, setCombinedDialogOpen] = useState(false);

  // Initialize wallet filter from query params if passed (e.g., ?wallet=VENDOR)
  const initialWalletFilter: WalletFilterType = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const w = (params.get('wallet') || '').toUpperCase();
    if (w === 'MAIN') return 'MAIN';
    if (w === 'VENDOR' || w === 'SALE') return 'VENDOR';
    if (w === 'EARNING') return 'EARNING';
    if (w === 'PRODUCT_LEVEL' || w === 'PRODUCTLEVEL') return 'PRODUCT_LEVEL';
    return 'ALL';
  }, [location.search]);

  const [walletFilter, setWalletFilter] = useState<WalletFilterType>(initialWalletFilter);

  const handleChange = (_e: any, newValue: any) => {
    setValue(newValue);
  };

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, pt: { xs: 2, sm: 4, md: 10 }, bgcolor: '#FFFFFF', minHeight: '100dvh' }}>
      <Box sx={{ mb: 3, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
        <Typography
          variant="h4"
          sx={{
            color: '#1e293b',
            fontWeight: 700,
            fontSize: { xs: '1.35rem', sm: '1.55rem', md: '1.75rem' },
            letterSpacing: '-0.02em',
          }}
        >
          Withdrawal Requests & Payouts
        </Typography>
        <Button
          variant="contained"
          startIcon={<CallSplitIcon />}
          onClick={() => setCombinedDialogOpen(true)}
          sx={{
            bgcolor: '#0a2558',
            fontWeight: 700,
            textTransform: 'none',
            borderRadius: '10px',
            px: 2.2,
            py: 1,
            width: { xs: '100%', sm: 'auto' },
            '&:hover': { bgcolor: '#1e3a8a' },
          }}
        >
          Combined Multi-Wallet Payout
        </Button>
      </Box>

      <CombinedPayoutDialog
        open={combinedDialogOpen}
        onClose={() => setCombinedDialogOpen(false)}
      />

      <Card sx={{ bgcolor: '#FFFFFF', borderRadius: '20px', border: '1.5px solid #E2E8F0', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.05)' }}>
        <CardContent sx={{ p: { xs: 2, md: 3 } }}>
          <Box className="tabs-list">
            <Tabs
              value={value}
              onChange={handleChange}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                borderBottom: '1px solid #E2E8F0',
                mb: 3,
                '& .MuiTab-root': {
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#64748B',
                  '&.Mui-selected': {
                    color: '#FE8001'
                  }
                },
                '& .MuiTabs-indicator': {
                  backgroundColor: '#FE8001',
                  height: 3
                }
              }}
            >
              <Tab label="Pending Withdrawal Requests" />
              <Tab label="Processed Withdrawals" />
              <Tab label="Combined Multi-Wallet Payouts" />
            </Tabs>
            <Box className="tab-content">
              {value === 0 ? (
                <Requests
                  tabTitle="Pending Withdrawal Requests"
                  walletFilter={walletFilter}
                  setWalletFilter={setWalletFilter}
                />
              ) : value === 1 ? (
                <Proccessed
                  tabTitle="Processed Withdrawals"
                  walletFilter={walletFilter}
                  setWalletFilter={setWalletFilter}
                />
              ) : (
                <CombinedPayoutsTab />
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Payout;

const PayoutTable = ({
  data,
  columns,
  tabTitle,
  loading,
  walletFilter,
  setWalletFilter,
  walletCounts
}: PayoutTableProps) => {
  const [search, setSearch] = useState("");

  const filteredData = useMemo(() => {
    let result = data;

    // Filter by selected wallet
    if (walletFilter === 'MAIN') {
      result = result.filter(isMainWalletWithdrawal);
    } else if (walletFilter === 'VENDOR') {
      result = result.filter(isVendorWithdrawal);
    } else if (walletFilter === 'EARNING') {
      result = result.filter(isEarningWithdrawal);
    } else if (walletFilter === 'PRODUCT_LEVEL') {
      result = result.filter(isProductLevelWithdrawal);
    }

    // Filter by search string
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((row: any) => {
        return (
          String(row.member_id || '').toLowerCase().includes(q) ||
          String(row.member_code || '').toLowerCase().includes(q) ||
          String(row.Name || '').toLowerCase().includes(q) ||
          String(row.memberDetails?.Name || '').toLowerCase().includes(q) ||
          String(row.memberDetails?.name || '').toLowerCase().includes(q) ||
          String(row.memberDetails?.member_code || '').toLowerCase().includes(q) ||
          String(row.transaction_id || '').toLowerCase().includes(q) ||
          String(row.memberDetails?.mobileno || '').toLowerCase().includes(q) ||
          String(row.memberDetails?.account_number || '').toLowerCase().includes(q)
        );
      });
    }

    return result;
  }, [data, walletFilter, search]);

  return (
    <>
      {/* Wallet Filter Buttons Row */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', mb: 1.2 }}>
          Filter By Dedicated Wallet:
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Chip
            icon={<AppsIcon style={{ fontSize: 16, color: walletFilter === 'ALL' ? '#FFFFFF' : '#64748B' }} />}
            label={`All Wallets (${walletCounts.all})`}
            clickable
            onClick={() => setWalletFilter('ALL')}
            sx={{
              fontWeight: 800,
              fontSize: { xs: '0.78rem', sm: '0.85rem' },
              height: { xs: 34, sm: 38 },
              px: { xs: 0.5, sm: 1 },
              borderRadius: '10px',
              bgcolor: walletFilter === 'ALL' ? '#0F172A' : '#F1F5F9',
              color: walletFilter === 'ALL' ? '#FFFFFF' : '#0F172A',
              border: walletFilter === 'ALL' ? '1.5px solid #0F172A' : '1.5px solid #E2E8F0',
              '&:hover': { bgcolor: walletFilter === 'ALL' ? '#1E293B' : '#E2E8F0' }
            }}
          />

          <Chip
            icon={<AccountBalanceWalletIcon style={{ fontSize: 16, color: walletFilter === 'MAIN' ? '#FFFFFF' : '#10B981' }} />}
            label={`First / Deposit Wallet (${walletCounts.main})`}
            clickable
            onClick={() => setWalletFilter('MAIN')}
            sx={{
              fontWeight: 800,
              fontSize: { xs: '0.78rem', sm: '0.85rem' },
              height: { xs: 34, sm: 38 },
              px: { xs: 0.5, sm: 1 },
              borderRadius: '10px',
              bgcolor: walletFilter === 'MAIN' ? '#10B981' : '#ECFDF5',
              color: walletFilter === 'MAIN' ? '#FFFFFF' : '#065F46',
              border: walletFilter === 'MAIN' ? '1.5px solid #10B981' : '1.5px solid #A7F3D0',
              '&:hover': { bgcolor: walletFilter === 'MAIN' ? '#059669' : '#D1FAE5' }
            }}
          />

          <Chip
            icon={<StorefrontIcon style={{ fontSize: 16, color: walletFilter === 'VENDOR' ? '#FFFFFF' : '#FE8001' }} />}
            label={`Sale Value Wallet (${walletCounts.vendor})`}
            clickable
            onClick={() => setWalletFilter('VENDOR')}
            sx={{
              fontWeight: 800,
              fontSize: { xs: '0.78rem', sm: '0.85rem' },
              height: { xs: 34, sm: 38 },
              px: { xs: 0.5, sm: 1 },
              borderRadius: '10px',
              bgcolor: walletFilter === 'VENDOR' ? '#FE8001' : '#FFF7ED',
              color: walletFilter === 'VENDOR' ? '#FFFFFF' : '#C2410C',
              border: walletFilter === 'VENDOR' ? '1.5px solid #FE8001' : '1.5px solid #FFEDD5',
              '&:hover': { bgcolor: walletFilter === 'VENDOR' ? '#EA580C' : '#FED7AA' }
            }}
          />

          <Chip
            icon={<MonetizationOnIcon style={{ fontSize: 16, color: walletFilter === 'EARNING' ? '#FFFFFF' : '#059669' }} />}
            label={`Earning Wallet (${walletCounts.earning})`}
            clickable
            onClick={() => setWalletFilter('EARNING')}
            sx={{
              fontWeight: 800,
              fontSize: { xs: '0.78rem', sm: '0.85rem' },
              height: { xs: 34, sm: 38 },
              px: { xs: 0.5, sm: 1 },
              borderRadius: '10px',
              bgcolor: walletFilter === 'EARNING' ? '#059669' : '#ECFDF5',
              color: walletFilter === 'EARNING' ? '#FFFFFF' : '#065F46',
              border: walletFilter === 'EARNING' ? '1.5px solid #059669' : '1.5px solid #A7F3D0',
              '&:hover': { bgcolor: walletFilter === 'EARNING' ? '#047857' : '#D1FAE5' }
            }}
          />

          <Chip
            icon={<Inventory2Icon style={{ fontSize: 16, color: walletFilter === 'PRODUCT_LEVEL' ? '#FFFFFF' : '#0284C7' }} />}
            label={`Product Level Wallet (${walletCounts.productLevel})`}
            clickable
            onClick={() => setWalletFilter('PRODUCT_LEVEL')}
            sx={{
              fontWeight: 800,
              fontSize: { xs: '0.78rem', sm: '0.85rem' },
              height: { xs: 34, sm: 38 },
              px: { xs: 0.5, sm: 1 },
              borderRadius: '10px',
              bgcolor: walletFilter === 'PRODUCT_LEVEL' ? '#0284C7' : '#F0F9FF',
              color: walletFilter === 'PRODUCT_LEVEL' ? '#FFFFFF' : '#0369A1',
              border: walletFilter === 'PRODUCT_LEVEL' ? '1.5px solid #0284C7' : '1.5px solid #BAE6FD',
              '&:hover': { bgcolor: walletFilter === 'PRODUCT_LEVEL' ? '#0369A1' : '#E0F2FE' }
            }}
          />
        </Stack>
      </Box>

      {/* Header & Search */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: 'column', sm: 'row' },
          gap: "1rem",
          justifyContent: "space-between",
          alignItems: { xs: 'flex-start', sm: 'center' },
          mb: 2,
        }}
      >
        <Typography sx={{ color: "#0F172A", fontWeight: 800, fontSize: "1.1rem" }}>
          {tabTitle} {walletFilter !== 'ALL' && (
            <span style={{ color: '#FE8001', fontSize: '0.95rem' }}>
              • {walletFilter === 'MAIN' ? 'First / Deposit Wallet' : walletFilter === 'VENDOR' ? 'Sale Value Wallet' : walletFilter === 'EARNING' ? 'Earning Wallet' : 'Product Level Wallet'} ({filteredData.length})
            </span>
          )}
        </Typography>

        <TextField
          size="small"
          placeholder="Search by vendor, mobile, A/C..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: { xs: '100%', sm: 260 }, bgcolor: '#FFFFFF' }}
        />
      </Box>

      <Box sx={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <DataTable
          columns={columns}
          data={filteredData}
          pagination
          customStyles={DASHBOARD_CUTSOM_STYLE}
          paginationPerPage={25}
          progressPending={loading}
          paginationComponentOptions={{ noRowsPerPage: true }}
          highlightOnHover
          noDataComponent={<div style={{ padding: '2rem', color: '#64748B', fontWeight: 600 }}>No withdrawal requests found for this wallet.</div>}
        />
      </Box>
    </>
  );
};

export const Requests = ({
  tabTitle,
  walletFilter,
  setWalletFilter
}: {
  tabTitle: any;
  walletFilter: WalletFilterType;
  setWalletFilter: (val: WalletFilterType) => void;
}) => {
  const { data: pending = [], isFetching } = useGetPendingWithdrawals();
  const { mutate: approveTransaction, isPending } = useApproveWithdrawal();
  const [approveTarget, setApproveTarget] = useState<any>(null);
  const [remarks, setRemarks] = useState('');

  const handleOpenApproveDialog = (row: any) => {
    setApproveTarget(row);
    setRemarks('');
  };

  const handleCloseApproveDialog = () => {
    if (isPending) return;
    setApproveTarget(null);
    setRemarks('');
  };

  const handleConfirmApprove = () => {
    if (!approveTarget?.transaction_id) return;
    approveTransaction(
      {
        transactionId: approveTarget.transaction_id,
        remarks: remarks.trim(),
      },
      {
        onSettled: () => {
          setApproveTarget(null);
          setRemarks('');
        },
      }
    );
  };

  const getApproveAmount = (tx: any) => {
    const gross = parseFloat(tx?.vw_debit) || parseFloat(tx?.ew_debit) || parseFloat(tx?.gross_amount) || parseFloat(tx?.net_amount) || 0;
    return gross;
  };

  // Filter only withdrawal requests
  const withdrawalRequests = useMemo(() => {
    return (pending || []).filter((transaction: any) => {
      const transactionType = String(transaction.transaction_type || '').toLowerCase();
      const description = String(transaction.description || '').toLowerCase();

      return (
        transactionType.includes('withdrawal') ||
        description.includes('withdrawal request') ||
        description.includes('withdrawal')
      );
    });
  }, [pending]);

  const walletCounts = useMemo(() => {
    let main = 0;
    let vendor = 0;
    let earning = 0;
    let productLevel = 0;

    withdrawalRequests.forEach((tx: any) => {
      if (isProductLevelWithdrawal(tx)) {
        productLevel++;
      } else if (isVendorWithdrawal(tx)) {
        vendor++;
      } else if (isEarningWithdrawal(tx)) {
        earning++;
      } else {
        main++;
      }
    });

    return {
      all: withdrawalRequests.length,
      main,
      vendor,
      earning,
      productLevel
    };
  }, [withdrawalRequests]);

  const columns = useMemo(() => getRequestColumns(handleOpenApproveDialog), []);

  return (
    <>
      <PayoutTable
        data={withdrawalRequests}
        columns={columns}
        tabTitle={tabTitle}
        loading={isFetching || isPending}
        walletFilter={walletFilter}
        setWalletFilter={setWalletFilter}
        walletCounts={walletCounts}
      />

      <Dialog
        open={Boolean(approveTarget)}
        onClose={handleCloseApproveDialog}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: {
            borderRadius: '14px',
            overflow: 'hidden',
            border: '1px solid #E2E8F0',
          },
        }}
      >
        <DialogTitle
          sx={{
            bgcolor: '#0A2558',
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '1.05rem',
            py: 1.75,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>Approve Payout</span>
          <Typography variant="caption" sx={{ color: '#FED7AA', fontWeight: 700, fontFamily: 'monospace' }}>
            {approveTarget?.transaction_id || ''}
          </Typography>
        </DialogTitle>

        <DialogContent sx={{ pt: '18px !important', pb: 1.5 }}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              mb: 2,
              borderRadius: '10px',
              bgcolor: '#F8FAFC',
              borderColor: '#E2E8F0',
              display: 'flex',
              flexDirection: 'column',
              gap: 0.75,
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Vendor</Typography>
              <Typography variant="body2" sx={{ fontWeight: 800, color: '#0A2558', textAlign: 'right' }}>
                {approveTarget ? formatVendorNameAndCode(approveTarget) : '-'}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Payable Amount</Typography>
              <Typography variant="body1" sx={{ fontWeight: 900, color: '#15803D' }}>
                ₹{getApproveAmount(approveTarget).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
              <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>Bank A/C • IFSC</Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: '#334155', fontFamily: 'monospace' }}>
                {approveTarget?.memberDetails?.account_number || '-'} • {approveTarget?.memberDetails?.ifsc_code || '-'}
              </Typography>
            </Box>
          </Paper>

          <TextField
            label="Remarks (Shown on Voucher)"
            placeholder="Type UTR no., bank transfer mode, or payout note..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            fullWidth
            multiline
            minRows={3}
            autoFocus
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '10px',
              },
            }}
          />
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.25, pt: 1, gap: 1 }}>
          <Button
            onClick={handleCloseApproveDialog}
            disabled={isPending}
            variant="outlined"
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: '8px',
              color: '#475569',
              borderColor: '#CBD5E1',
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirmApprove}
            disabled={isPending}
            variant="contained"
            sx={{
              textTransform: 'none',
              fontWeight: 800,
              borderRadius: '8px',
              bgcolor: '#FE8001',
              '&:hover': { bgcolor: '#E06F00' },
              px: 2.5,
            }}
          >
            {isPending ? 'Approving...' : 'Confirm Payout'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export const Proccessed = ({
  tabTitle,
  walletFilter,
  setWalletFilter
}: {
  tabTitle: any;
  walletFilter: WalletFilterType;
  setWalletFilter: (val: WalletFilterType) => void;
}) => {
  const { data: Approved = [], isFetching } = useGetApprovedWithdrawals();

  // Filter only processed withdrawals
  const filteredData = useMemo(() => {
    return (Approved || []).filter((transaction: any) => {
      const description = String(transaction.description || '').toLowerCase();
      const transactionType = String(transaction.transaction_type || '').toLowerCase();

      const isWithdrawal = (
        transactionType.includes('withdrawal') ||
        description.includes('withdrawal request') ||
        description.includes('withdrawal')
      );

      const isLevelBenefits = description.includes('level benefit') ||
        description.includes('level benefits') ||
        transactionType.includes('level benefit') ||
        transactionType.includes('level benefits');

      const isDirectBenefits = description.includes('direct benefit') ||
        description.includes('direct benefits') ||
        transactionType.includes('direct benefit') ||
        transactionType.includes('direct benefits');

      return isWithdrawal && !isLevelBenefits && !isDirectBenefits;
    });
  }, [Approved]);

  const walletCounts = useMemo(() => {
    let main = 0;
    let vendor = 0;
    let earning = 0;
    let productLevel = 0;

    filteredData.forEach((tx: any) => {
      if (isProductLevelWithdrawal(tx)) {
        productLevel++;
      } else if (isVendorWithdrawal(tx)) {
        vendor++;
      } else if (isEarningWithdrawal(tx)) {
        earning++;
      } else {
        main++;
      }
    });

    return {
      all: filteredData.length,
      main,
      vendor,
      earning,
      productLevel
    };
  }, [filteredData]);

  const columns = useMemo(() => getProccessedColumns(), []);

  return (
    <PayoutTable
      data={filteredData}
      columns={columns}
      tabTitle={tabTitle}
      loading={isFetching}
      walletFilter={walletFilter}
      setWalletFilter={setWalletFilter}
      walletCounts={walletCounts}
    />
  );
};

const CombinedPayoutsTab = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [search, setSearch] = useState('');
  const { data: batches = [], isLoading } = useGetCombinedPayouts('All');
  const processBatch = useProcessCombinedPayout();

  const filteredBatches = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return batches;
    return batches.filter((b: any) =>
      [b.batch_payout_id, b.member_id, b.member_code, b.member_name, b.status]
        .some((v) => String(v || '').toLowerCase().includes(q))
    );
  }, [batches, search]);

  const columns = [
    {
      name: 'Date',
      selector: (row: any) => getFormattedDate(row.createdAt),
      sortable: true,
      minWidth: '120px',
    },
    {
      name: 'Batch ID',
      selector: (row: any) => row.batch_payout_id,
      minWidth: '175px',
      cell: (row: any) => (
        <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>
          {row.batch_payout_id}
        </Typography>
      ),
    },
    {
      name: 'Vendor',
      selector: (row: any) => `${row.member_name || ''} (${row.member_code || row.member_id})`,
      minWidth: '180px',
      wrap: true,
    },
    {
      name: 'Merged Wallets & Split Shares',
      minWidth: '280px',
      wrap: true,
      cell: (row: any) => (
        <Stack direction="row" flexWrap="wrap" gap={0.6} sx={{ py: 0.6 }}>
          {(row.wallet_allocations || []).map((alloc: any) => (
            <Chip
              key={alloc.wallet_key}
              size="small"
              label={`${alloc.wallet_label}: ₹${Number(alloc.amount || 0).toLocaleString('en-IN')}`}
              sx={{
                fontSize: '0.72rem',
                fontWeight: 700,
                bgcolor: '#f1f5f9',
                color: '#0f172a',
              }}
            />
          ))}
        </Stack>
      ),
    },
    {
      name: 'Net Payout',
      selector: (row: any) => row.net_amount,
      sortable: true,
      minWidth: '120px',
      cell: (row: any) => (
        <Typography sx={{ fontWeight: 800, color: '#15803d', fontSize: '0.9rem' }}>
          ₹{Number(row.net_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </Typography>
      ),
    },
    {
      name: 'Status',
      selector: (row: any) => row.status,
      minWidth: '120px',
      cell: (row: any) => (
        <Chip
          label={row.status}
          size="small"
          color={row.status === 'Completed' ? 'success' : row.status === 'Pending' ? 'warning' : 'default'}
          sx={{ fontWeight: 700, fontSize: '0.72rem' }}
        />
      ),
    },
    {
      name: 'Action / Ledger Split',
      minWidth: '175px',
      cell: (row: any) =>
        row.status === 'Pending' ? (
          <Button
            size="small"
            variant="contained"
            disabled={processBatch.isPending}
            onClick={() => processBatch.mutate(row.batch_payout_id)}
            sx={{ bgcolor: '#0a2558', textTransform: 'none', fontWeight: 700, fontSize: '0.75rem' }}
          >
            Process & Split
          </Button>
        ) : (
          <Chip
            icon={<CallSplitIcon sx={{ fontSize: 14 }} />}
            label={`${(row.split_transaction_ids || []).length} Ledger Entries`}
            size="small"
            variant="outlined"
            color="primary"
            sx={{ fontWeight: 700, fontSize: '0.72rem' }}
          />
        ),
    },
  ];

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b' }}>
          Combined Multi-Wallet Payouts ({filteredBatches.length})
        </Typography>
        <TextField
          size="small"
          placeholder="Search batch, vendor, status..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ width: { xs: '100%', sm: 260 } }}
        />
      </Box>
      {isMobile ? (
        filteredBatches.length === 0 ? (
          <Typography variant="body2" sx={{ py: 4, color: '#64748b', textAlign: 'center' }}>
            {isLoading ? 'Loading combined payouts...' : 'No combined multi-wallet payouts found yet.'}
          </Typography>
        ) : (
          <Stack spacing={1.2}>
            {filteredBatches.map((row: any) => (
              <Paper
                key={row.batch_payout_id}
                variant="outlined"
                sx={{ p: 1.5, borderRadius: '12px', borderColor: '#e2e8f0' }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.6 }}>
                  <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a', wordBreak: 'break-all' }}>
                    {row.batch_payout_id}
                  </Typography>
                  <Chip
                    label={row.status}
                    size="small"
                    color={row.status === 'Completed' ? 'success' : row.status === 'Pending' ? 'warning' : 'default'}
                    sx={{ fontWeight: 700, fontSize: '0.7rem', height: 22 }}
                  />
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#1e293b' }}>
                  {row.member_name || 'Vendor'} ({row.member_code || row.member_id})
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 0.8 }}>
                  {getFormattedDate(row.createdAt)}
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={0.6} sx={{ mb: 1 }}>
                  {(row.wallet_allocations || []).map((alloc: any) => (
                    <Chip
                      key={alloc.wallet_key}
                      size="small"
                      label={`${alloc.wallet_label}: ₹${Number(alloc.amount || 0).toLocaleString('en-IN')}`}
                      sx={{ fontSize: '0.7rem', fontWeight: 700, bgcolor: '#f1f5f9' }}
                    />
                  ))}
                </Stack>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 0.8, borderTop: '1px dashed #e2e8f0' }}>
                  <Typography sx={{ fontWeight: 800, color: '#15803d', fontSize: '0.95rem' }}>
                    Net: ₹{Number(row.net_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </Typography>
                  {row.status === 'Pending' ? (
                    <Button
                      size="small"
                      variant="contained"
                      disabled={processBatch.isPending}
                      onClick={() => processBatch.mutate(row.batch_payout_id)}
                      sx={{ bgcolor: '#0a2558', textTransform: 'none', fontWeight: 700, fontSize: '0.75rem' }}
                    >
                      Process & Split
                    </Button>
                  ) : (
                    <Chip
                      icon={<CallSplitIcon sx={{ fontSize: 14 }} />}
                      label={`${(row.split_transaction_ids || []).length} Split`}
                      size="small"
                      variant="outlined"
                      color="primary"
                      sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                    />
                  )}
                </Box>
              </Paper>
            ))}
          </Stack>
        )
      ) : (
        <Box sx={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <DataTable
            columns={columns}
            data={filteredBatches}
            customStyles={DASHBOARD_CUTSOM_STYLE}
            progressPending={isLoading}
            pagination
            paginationPerPage={25}
            highlightOnHover
            responsive
            noDataComponent={
              <Typography variant="body2" sx={{ py: 4, color: '#64748b' }}>
                No combined multi-wallet payouts found yet.
              </Typography>
            }
          />
        </Box>
      )}
    </Box>
  );
};
