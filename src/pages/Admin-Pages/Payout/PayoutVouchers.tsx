import React, { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import DataTable from 'react-data-table-component';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import StorefrontIcon from '@mui/icons-material/Storefront';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import AppsIcon from '@mui/icons-material/Apps';
import { useGetApprovedWithdrawals } from '../../../api/Memeber';
import { DASHBOARD_CUTSOM_STYLE, formatVendorNameAndCode } from '../../../utils/DataTableColumnsProvider';
import { getFormattedDate } from '../../../utils/common';
import PayoutVoucherDialog, {
  downloadVoucherAsPng,
  getPayoutAmounts,
  getWalletLabelForTx,
  openPrintableVoucherSheet,
} from '../../../components/Bond/PayoutVoucher';

type WalletFilterType = 'ALL' | 'MAIN' | 'VENDOR' | 'EARNING' | 'PRODUCT_LEVEL';

const isProductLevelTx = (tx: any): boolean => {
  const type = String(tx.transaction_type || '').toLowerCase();
  const desc = String(tx.description || '').toLowerCase();
  return type.includes('product level') || desc.includes('product level');
};

const isEarningTx = (tx: any): boolean => {
  const type = String(tx.transaction_type || '').toLowerCase();
  const desc = String(tx.description || '').toLowerCase();
  return (
    type.includes('earning') ||
    desc.includes('earning') ||
    Number(tx.ew_debit) > 0 ||
    desc.includes('level benefits')
  );
};

const isVendorTx = (tx: any): boolean => {
  const type = String(tx.transaction_type || '').toLowerCase();
  const desc = String(tx.description || '').toLowerCase();
  return (
    !isProductLevelTx(tx) &&
    !isEarningTx(tx) &&
    (type.includes('vendor') || desc.includes('vendor') || Number(tx.vw_debit) > 0)
  );
};

const PayoutVouchers: React.FC = () => {
  const { data: approved = [], isFetching } = useGetApprovedWithdrawals();

  const [search, setSearch] = useState('');
  const [walletFilter, setWalletFilter] = useState<WalletFilterType>('ALL');
  const [selectedVoucherTx, setSelectedVoucherTx] = useState<any>(null);
  const [selectedRows, setSelectedRows] = useState<any[]>([]);

  // Keep only successfully completed withdrawal/payout records
  const successfulPayouts = useMemo(() => {
    return (approved || []).filter((tx: any) => {
      const desc = String(tx.description || '').toLowerCase();
      const type = String(tx.transaction_type || '').toLowerCase();
      const status = String(tx.status || '').toLowerCase();

      const isWithdrawal =
        type.includes('withdrawal') ||
        desc.includes('withdrawal request') ||
        desc.includes('withdrawal');

      const isBenefitCredit =
        desc.includes('level benefit') ||
        desc.includes('level benefits') ||
        type.includes('level benefit') ||
        type.includes('level benefits') ||
        desc.includes('direct benefit') ||
        desc.includes('direct benefits') ||
        type.includes('direct benefit') ||
        type.includes('direct benefits');

      const isSuccess = status === 'completed' || status === 'approved';
      return isWithdrawal && !isBenefitCredit && isSuccess;
    });
  }, [approved]);

  const walletCounts = useMemo(() => {
    let main = 0;
    let vendor = 0;
    let earning = 0;
    let productLevel = 0;

    successfulPayouts.forEach((tx: any) => {
      if (isProductLevelTx(tx)) productLevel++;
      else if (isVendorTx(tx)) vendor++;
      else if (isEarningTx(tx)) earning++;
      else main++;
    });

    return {
      all: successfulPayouts.length,
      main,
      vendor,
      earning,
      productLevel,
    };
  }, [successfulPayouts]);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();

    return successfulPayouts.filter((tx: any) => {
      if (walletFilter === 'PRODUCT_LEVEL' && !isProductLevelTx(tx)) return false;
      if (walletFilter === 'VENDOR' && !isVendorTx(tx)) return false;
      if (walletFilter === 'EARNING' && !isEarningTx(tx)) return false;
      if (walletFilter === 'MAIN' && (isProductLevelTx(tx) || isVendorTx(tx) || isEarningTx(tx))) return false;

      if (!q) return true;
      const member = tx.memberDetails || {};
      const haystack = [
        tx.receipt_no,
        tx.transaction_id,
        tx.reference_no,
        tx.member_id,
        tx.remarks,
        member.Name,
        member.name,
        member.member_code,
        member.mobileno,
        member.account_number,
        member.ifsc_code,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [successfulPayouts, walletFilter, search]);

  const totalPaidAmount = useMemo(() => {
    return filteredData.reduce((sum: number, tx: any) => sum + getPayoutAmounts(tx).net, 0);
  }, [filteredData]);

  const columns = useMemo(
    () => [
      {
        name: 'Date',
        selector: (row: any) =>
          getFormattedDate(row.approved_at || row.transaction_date || row.updatedAt || row.createdAt) || '-',
        sortable: true,
        minWidth: '110px',
      },
      {
        name: 'Receipt No.',
        selector: (row: any) => row.receipt_no || '-',
        sortable: true,
        minWidth: '130px',
        cell: (row: any) => (
          <Typography
            variant="caption"
            sx={{
              fontFamily: 'monospace',
              fontWeight: 900,
              color: row.receipt_no ? '#DC2626' : '#64748B',
              fontSize: '0.84rem',
            }}
          >
            {row.receipt_no || '-'}
          </Typography>
        ),
      },
      {
        name: 'Tx ID',
        selector: (row: any) => row.transaction_id || '-',
        sortable: true,
        minWidth: '145px',
        cell: (row: any) => (
          <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#0A2558' }}>
            {row.transaction_id || '-'}
          </Typography>
        ),
      },
      {
        name: 'Wallet Type',
        selector: (row: any) => getWalletLabelForTx(row),
        sortable: true,
        minWidth: '150px',
      },
      {
        name: 'Vendor',
        selector: (row: any) => formatVendorNameAndCode(row),
        sortable: true,
        minWidth: '190px',
        wrap: true,
        cell: (row: any) => (
          <span style={{ fontWeight: 800, color: '#0284c7', fontSize: '13px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
            {formatVendorNameAndCode(row)}
          </span>
        ),
      },
      {
        name: 'Mobile No.',
        selector: (row: any) => row.memberDetails?.mobileno || row.memberDetails?.contactno || '-',
        sortable: true,
        minWidth: '115px',
      },
      {
        name: 'Paid Amount',
        selector: (row: any) => getPayoutAmounts(row).net,
        sortable: true,
        minWidth: '125px',
        cell: (row: any) => {
          const { net } = getPayoutAmounts(row);
          return (
            <Typography sx={{ fontWeight: 800, color: '#15803D', fontSize: '0.88rem', whiteSpace: 'nowrap' }}>
              ₹{net.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          );
        },
      },
      {
        name: 'Remarks',
        selector: (row: any) => row.remarks || '-',
        sortable: true,
        minWidth: '165px',
        wrap: true,
        cell: (row: any) => (
          <span style={{ color: row.remarks ? '#0F172A' : '#94A3B8', fontSize: '12.5px', whiteSpace: 'normal', wordBreak: 'break-word' }}>
            {row.remarks || '-'}
          </span>
        ),
      },
      {
        name: 'Status',
        selector: (row: any) => row.status || 'Completed',
        sortable: true,
        minWidth: '105px',
        cell: (row: any) => (
          <span
            style={{
              display: 'inline-block',
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              backgroundColor: '#DCFCE7',
              color: '#15803D',
            }}
          >
            {row.status || 'Completed'}
          </span>
        ),
      },
      {
        name: 'Voucher',
        minWidth: '165px',
        center: true,
        button: true,
        cell: (row: any) => (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<ReceiptLongIcon sx={{ fontSize: 15 }} />}
              onClick={() => setSelectedVoucherTx(row)}
              sx={{
                bgcolor: '#0A2558',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.76rem',
                textTransform: 'none',
                whiteSpace: 'nowrap',
                px: 1.4,
                py: 0.55,
                borderRadius: '8px',
                '&:hover': { bgcolor: '#FE8001' },
              }}
            >
              Voucher
            </Button>
            <Tooltip title="Download Voucher PNG">
              <IconButton
                size="small"
                onClick={() => downloadVoucherAsPng(row)}
                aria-label="Download voucher"
                sx={{
                  bgcolor: '#FFF7ED',
                  color: '#FE8001',
                  border: '1px solid #FED7AA',
                  borderRadius: '8px',
                  '&:hover': { bgcolor: '#FE8001', color: '#FFFFFF' },
                }}
              >
                <DownloadIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </Tooltip>
          </Box>
        ),
        sortable: false,
      },
    ],
    []
  );

  return (
    <Box sx={{ p: { xs: 1.25, sm: 2, md: 3 }, pt: { xs: 2, sm: 4, md: 10 }, bgcolor: '#FFFFFF', minHeight: '100dvh' }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{ fontSize: { xs: '1.3rem', sm: '1.65rem', md: '1.9rem' }, fontWeight: 800, color: '#0A2558' }}
          >
            Payout Vouchers
          </Typography>
          <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 600, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
            Completed payouts with vendor details, bank summary &amp; admin remarks
          </Typography>
        </Box>

        <Paper
          variant="outlined"
          sx={{
            px: { xs: 1.5, sm: 2 },
            py: 1,
            borderRadius: '12px',
            bgcolor: '#ECFDF5',
            borderColor: '#A7F3D0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="caption" sx={{ color: '#047857', fontWeight: 700, display: 'block' }}>
              Vouchers: {filteredData.length}
            </Typography>
            <Typography variant="subtitle1" sx={{ color: '#15803D', fontWeight: 900, fontSize: { xs: '0.95rem', sm: '1rem' } }}>
              Total Paid: ₹{totalPaidAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>
        </Paper>
      </Box>

      <Card sx={{ borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)' }}>
        <CardContent sx={{ p: { xs: 1.25, sm: 2.5 } }}>
          {/* Responsive horizontally swipeable / wrapping filter chips */}
          <Stack
            direction="row"
            spacing={0.85}
            sx={{
              mb: 1.75,
              flexWrap: { xs: 'nowrap', md: 'wrap' },
              overflowX: { xs: 'auto', md: 'visible' },
              pb: { xs: 0.75, md: 0 },
              WebkitOverflowScrolling: 'touch',
            }}
          >
            <Chip
              icon={<AppsIcon style={{ fontSize: 16, color: walletFilter === 'ALL' ? '#FFFFFF' : '#64748B' }} />}
              label={`All Wallets (${walletCounts.all})`}
              clickable
              onClick={() => setWalletFilter('ALL')}
              sx={{
                flexShrink: 0,
                fontWeight: 800,
                fontSize: { xs: '0.76rem', sm: '0.84rem' },
                bgcolor: walletFilter === 'ALL' ? '#0A2558' : '#F1F5F9',
                color: walletFilter === 'ALL' ? '#FFFFFF' : '#0F172A',
                '&:hover': { bgcolor: walletFilter === 'ALL' ? '#1E3A8A' : '#E2E8F0' },
              }}
            />
            <Chip
              icon={<AccountBalanceWalletIcon style={{ fontSize: 16, color: walletFilter === 'MAIN' ? '#FFFFFF' : '#10B981' }} />}
              label={`Deposit (${walletCounts.main})`}
              clickable
              onClick={() => setWalletFilter('MAIN')}
              sx={{
                flexShrink: 0,
                fontWeight: 800,
                fontSize: { xs: '0.76rem', sm: '0.84rem' },
                bgcolor: walletFilter === 'MAIN' ? '#10B981' : '#ECFDF5',
                color: walletFilter === 'MAIN' ? '#FFFFFF' : '#065F46',
                '&:hover': { bgcolor: walletFilter === 'MAIN' ? '#059669' : '#D1FAE5' },
              }}
            />
            <Chip
              icon={<StorefrontIcon style={{ fontSize: 16, color: walletFilter === 'VENDOR' ? '#FFFFFF' : '#FE8001' }} />}
              label={`Sale Value (${walletCounts.vendor})`}
              clickable
              onClick={() => setWalletFilter('VENDOR')}
              sx={{
                flexShrink: 0,
                fontWeight: 800,
                fontSize: { xs: '0.76rem', sm: '0.84rem' },
                bgcolor: walletFilter === 'VENDOR' ? '#FE8001' : '#FFF7ED',
                color: walletFilter === 'VENDOR' ? '#FFFFFF' : '#C2410C',
                '&:hover': { bgcolor: walletFilter === 'VENDOR' ? '#EA580C' : '#FED7AA' },
              }}
            />
            <Chip
              icon={<MonetizationOnIcon style={{ fontSize: 16, color: walletFilter === 'EARNING' ? '#FFFFFF' : '#059669' }} />}
              label={`Earning (${walletCounts.earning})`}
              clickable
              onClick={() => setWalletFilter('EARNING')}
              sx={{
                flexShrink: 0,
                fontWeight: 800,
                fontSize: { xs: '0.76rem', sm: '0.84rem' },
                bgcolor: walletFilter === 'EARNING' ? '#059669' : '#ECFDF5',
                color: walletFilter === 'EARNING' ? '#FFFFFF' : '#065F46',
                '&:hover': { bgcolor: walletFilter === 'EARNING' ? '#047857' : '#D1FAE5' },
              }}
            />
            <Chip
              icon={<Inventory2Icon style={{ fontSize: 16, color: walletFilter === 'PRODUCT_LEVEL' ? '#FFFFFF' : '#0284C7' }} />}
              label={`Product Level (${walletCounts.productLevel})`}
              clickable
              onClick={() => setWalletFilter('PRODUCT_LEVEL')}
              sx={{
                flexShrink: 0,
                fontWeight: 800,
                fontSize: { xs: '0.76rem', sm: '0.84rem' },
                bgcolor: walletFilter === 'PRODUCT_LEVEL' ? '#0284C7' : '#F0F9FF',
                color: walletFilter === 'PRODUCT_LEVEL' ? '#FFFFFF' : '#0369A1',
                '&:hover': { bgcolor: walletFilter === 'PRODUCT_LEVEL' ? '#0369A1' : '#E0F2FE' },
              }}
            />
          </Stack>

          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'stretch', sm: 'center' },
              gap: 1.25,
              mb: 1.75,
            }}
          >
            <Button
              variant="contained"
              size="small"
              startIcon={<PrintIcon />}
              disabled={filteredData.length === 0}
              onClick={() => openPrintableVoucherSheet(selectedRows.length > 0 ? selectedRows : filteredData)}
              sx={{
                bgcolor: '#0A2558',
                color: '#FFFFFF',
                fontWeight: 800,
                textTransform: 'none',
                borderRadius: '10px',
                px: 2,
                py: 0.9,
                '&:hover': { bgcolor: '#FE8001' },
              }}
            >
              {selectedRows.length > 0
                ? `Print Selected Sheet (${selectedRows.length} • 3/Page)`
                : `Print Sheet (3/Page • ${filteredData.length})`}
            </Button>

            <TextField
              size="small"
              placeholder="Search by receipt no, vendor, code, Tx ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ width: { xs: '100%', sm: 320 }, bgcolor: '#FFFFFF' }}
            />
          </Box>

          {/* Row Table Format Only (scrollable horizontally on mobile) */}
          <Box
            sx={{
              width: '100%',
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
              borderRadius: '10px',
              border: '1px solid #E2E8F0',
            }}
          >
            <DataTable
              columns={columns}
              data={filteredData}
              selectableRows
              onSelectedRowsChange={(state) => setSelectedRows(state.selectedRows || [])}
              pagination
              customStyles={DASHBOARD_CUTSOM_STYLE}
              paginationPerPage={25}
              progressPending={isFetching}
              paginationRowsPerPageOptions={[25, 50, 100]}
              highlightOnHover
              noDataComponent={
                <div style={{ padding: '2rem', color: '#64748B', fontWeight: 600 }}>
                  No successful payout vouchers found.
                </div>
              }
            />
          </Box>
        </CardContent>
      </Card>

      <PayoutVoucherDialog
        open={Boolean(selectedVoucherTx)}
        onClose={() => setSelectedVoucherTx(null)}
        transaction={selectedVoucherTx}
      />
    </Box>
  );
};

export default PayoutVouchers;
