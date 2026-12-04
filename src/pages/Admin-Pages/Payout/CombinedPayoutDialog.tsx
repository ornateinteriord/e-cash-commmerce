import React, { useMemo, useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Switch,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CallSplitIcon from '@mui/icons-material/CallSplit';
import CloseIcon from '@mui/icons-material/Close';
import { useCreateCombinedPayout, useGetAllMembersDetails } from '../../../api/Admin';
import { useGetPendingWithdrawals } from '../../../api/Memeber';
import { getFormattedDate } from '../../../utils/common';

// const DEDUCTION_RATE = 0.05; // 5% auto-deduction matching wallet withdrawal logic
const DEDUCTION_RATE = 0; // 5% deduction temporarily disabled

const classifyWalletMeta = (tx: any): { key: string; label: string; color: string; bg: string } => {
  const type = String(tx?.transaction_type || '').toLowerCase();
  const desc = String(tx?.description || '').toLowerCase();

  if (type.includes('product level') || desc.includes('product level')) {
    return { key: 'product_level_wallet', label: 'Product Level Wallet', color: '#0284c7', bg: '#e0f2fe' };
  }
  if (
    type.includes('earning withdrawal') ||
    desc.includes('earning wallet') ||
    desc.includes('earning withdrawal') ||
    (type.includes('earning') && !desc.includes('sale value') && !desc.includes('vendor wallet'))
  ) {
    return { key: 'earning_wallet', label: 'Earning Wallet', color: '#15803d', bg: '#dcfce7' };
  }
  if (
    type.includes('vendor withdrawal') ||
    desc.includes('vendor wallet') ||
    desc.includes('sale value') ||
    parseFloat(tx?.vw_debit || 0) > 0 ||
    (type.includes('vendor') && !desc.includes('earning'))
  ) {
    return { key: 'vendor_wallet', label: 'Vendor (Sale Value) Wallet', color: '#c2410c', bg: '#ffedd5' };
  }
  return { key: 'wallet_balance', label: 'Main / Deposit Wallet', color: '#0f766e', bg: '#ccfbf1' };
};

const extractPendingGross = (tx: any): number => {
  const val =
    parseFloat(tx?.gross_amount) ||
    parseFloat(tx?.vw_debit) ||
    parseFloat(tx?.ew_debit) ||
    parseFloat(tx?.withdrawal_amount) ||
    parseFloat(tx?.amount) ||
    0;
  return Math.round(val * 100) / 100;
};

interface VendorPendingGroup {
  memberId: string;
  memberCode: string;
  name: string;
  phone: string;
  requests: {
    transaction_id: string;
    date: string;
    walletKey: string;
    walletLabel: string;
    walletColor: string;
    walletBg: string;
    gross: number;
    deduction: number;
    net: number;
    description: string;
  }[];
  walletCount: number;
}

interface CombinedPayoutDialogProps {
  open: boolean;
  onClose: () => void;
}

const CombinedPayoutDialog: React.FC<CombinedPayoutDialogProps> = ({ open, onClose }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { data: pendingList = [], isLoading: isPendingLoading } = useGetPendingWithdrawals();
  const { data: allMembers = [] } = useGetAllMembersDetails();
  const createCombinedPayout = useCreateCombinedPayout();

  const memberLookup = useMemo(() => {
    const map = new Map<string, any>();
    if (Array.isArray(allMembers)) {
      allMembers.forEach((m: any) => {
        if (m.Member_id) map.set(String(m.Member_id).trim(), m);
        if (m.member_id) map.set(String(m.member_id).trim(), m);
      });
    }
    return map;
  }, [allMembers]);

  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [selectedTxIds, setSelectedTxIds] = useState<Record<string, boolean>>({});
  const [paymentMode, setPaymentMode] = useState<'Manual' | 'Bank Transfer' | 'UPI' | 'Cashfree'>('Manual');
  const [remarks, setRemarks] = useState<string>('');
  const [processImmediately, setProcessImmediately] = useState<boolean>(true);
  const [validationError, setValidationError] = useState<string>('');

  // Group ONLY pending withdrawal requests by vendor (excluding level/direct benefits)
  const vendorGroups = useMemo<VendorPendingGroup[]>(() => {
    if (!Array.isArray(pendingList)) return [];
    const map = new Map<string, VendorPendingGroup>();

    pendingList.forEach((tx: any) => {
      const type = String(tx.transaction_type || '').toLowerCase();
      const desc = String(tx.description || '').toLowerCase();
      const isWithdrawal =
        type.includes('withdrawal') ||
        desc.includes('withdrawal request') ||
        desc.includes('withdrawal');
      const isNonWithdrawalBenefit =
        type.includes('level benefit') ||
        desc.includes('level benefit') ||
        type.includes('direct benefit') ||
        desc.includes('direct benefit');

      if (!isWithdrawal || isNonWithdrawalBenefit) return;

      const gross = extractPendingGross(tx);
      if (gross <= 0 || !tx.transaction_id || !tx.member_id) return;

      const meta = classifyWalletMeta(tx);
      // 5% deduction temporarily disabled (ignore stored deduction on pending requests too)
      // const existingDed = Math.round((parseFloat(tx.deduction) || 0) * 100) / 100;
      // const deduction = existingDed > 0 ? existingDed : Math.round(gross * DEDUCTION_RATE * 100) / 100;
      const deduction = Math.round(gross * DEDUCTION_RATE * 100) / 100;
      const net = Math.round((gross - deduction) * 100) / 100;

      const mId = String(tx.member_id).trim();
      const memberDoc = memberLookup.get(mId);
      const resolvedName =
        tx.memberDetails?.Name ||
        tx.memberDetails?.name ||
        memberDoc?.Name ||
        memberDoc?.name ||
        tx.Name ||
        'Vendor';
      const resolvedCode =
        tx.memberDetails?.member_code ||
        memberDoc?.member_code ||
        tx.member_code ||
        '';
      const resolvedPhone =
        tx.memberDetails?.mobileno ||
        tx.memberDetails?.contactno ||
        memberDoc?.mobileno ||
        tx.mobileno ||
        '';

      if (!map.has(mId)) {
        map.set(mId, {
          memberId: mId,
          memberCode: resolvedCode,
          name: resolvedName,
          phone: resolvedPhone,
          requests: [],
          walletCount: 0,
        });
      }

      map.get(mId)!.requests.push({
        transaction_id: tx.transaction_id,
        date: tx.transaction_date || tx.createdAt,
        walletKey: meta.key,
        walletLabel: meta.label,
        walletColor: meta.color,
        walletBg: meta.bg,
        gross,
        deduction,
        net,
        description: tx.description || meta.label,
      });
    });

    const groups = Array.from(map.values()).map((g) => ({
      ...g,
      walletCount: new Set(g.requests.map((r) => r.walletKey)).size,
    }));

    // Show multi-wallet vendors first, then single-wallet vendors
    groups.sort((a, b) => b.walletCount - a.walletCount || b.requests.length - a.requests.length);
    return groups;
  }, [pendingList, memberLookup]);

  const selectedVendorGroup = useMemo(
    () => vendorGroups.find((g) => g.memberId === selectedVendorId) || null,
    [vendorGroups, selectedVendorId]
  );

  const selectedRequests = useMemo(() => {
    if (!selectedVendorGroup) return [];
    return selectedVendorGroup.requests.filter((r) => !!selectedTxIds[r.transaction_id]);
  }, [selectedVendorGroup, selectedTxIds]);

  const totals = useMemo(() => {
    const gross = Math.round(selectedRequests.reduce((s, r) => s + r.gross, 0) * 100) / 100;
    const deduction = Math.round(selectedRequests.reduce((s, r) => s + r.deduction, 0) * 100) / 100;
    const net = Math.round((gross - deduction) * 100) / 100;
    return { gross, deduction, net };
  }, [selectedRequests]);

  const handleVendorChange = (group: VendorPendingGroup | null) => {
    setSelectedVendorId(group ? group.memberId : null);
    setValidationError('');
    if (group) {
      const nextSelected: Record<string, boolean> = {};
      group.requests.forEach((r) => {
        nextSelected[r.transaction_id] = true;
      });
      setSelectedTxIds(nextSelected);
    } else {
      setSelectedTxIds({});
    }
  };

  const handleToggleRequest = (txId: string) => {
    setSelectedTxIds((prev) => ({ ...prev, [txId]: !prev[txId] }));
    setValidationError('');
  };

  const handleResetAndClose = () => {
    setValidationError('');
    setSelectedVendorId(null);
    setSelectedTxIds({});
    setRemarks('');
    onClose();
  };

  const handleSubmit = async () => {
    setValidationError('');
    if (!selectedVendorGroup) {
      setValidationError('Please select a vendor with pending withdrawal requests.');
      return;
    }
    if (selectedRequests.length === 0) {
      setValidationError('Select at least one pending withdrawal request to merge.');
      return;
    }

    try {
      const res = await createCombinedPayout.mutateAsync({
        member_id: selectedVendorGroup.memberId,
        source_transaction_ids: selectedRequests.map((r) => r.transaction_id),
        payment_mode: paymentMode,
        remarks: remarks.trim(),
        process_immediately: processImmediately,
      });

      if (res?.success) {
        handleResetAndClose();
      }
    } catch {
      // Error toast is handled by mutation onError
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleResetAndClose}
      maxWidth="md"
      fullWidth
      fullScreen={isMobile}
    >
      <DialogTitle
        sx={{
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          bgcolor: '#0a2558',
          color: '#fff',
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <AccountBalanceWalletIcon sx={{ fontSize: { xs: 20, sm: 24 }, flexShrink: 0 }} />
          <Typography
            component="span"
            noWrap
            sx={{ fontWeight: 800, fontSize: { xs: '1rem', sm: '1.2rem' } }}
          >
            Combined Multi-Wallet Payout
          </Typography>
        </Box>
        <IconButton onClick={handleResetAndClose} size="small" sx={{ color: '#fff' }} aria-label="Close">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: { xs: 1.75, sm: 2.2 },
          px: { xs: 1.75, sm: 3 },
          py: { xs: 2, sm: 2.5 },
        }}
      >
        <Autocomplete
          options={vendorGroups}
          loading={isPendingLoading}
          value={selectedVendorGroup}
          onChange={(_, val) => handleVendorChange(val)}
          getOptionLabel={(opt) =>
            `${opt.name} (${opt.memberCode ? `${opt.memberCode} • ` : ''}${opt.memberId}) — ${opt.requests.length} pending (${opt.walletCount} wallets)`
          }
          filterOptions={(options, { inputValue }) => {
            const q = inputValue.toLowerCase().trim();
            if (!q) return options;
            return options.filter((opt) =>
              [opt.name, opt.memberCode, opt.memberId, opt.phone]
                .some((v) => String(v || '').toLowerCase().includes(q))
            );
          }}
          noOptionsText="No vendors with pending withdrawal requests"
          renderInput={(params) => (
            <TextField
              {...params}
              label="Select Vendor (Pending Withdrawals Only)"
              size="small"
              placeholder="Search vendor with pending withdrawal..."
            />
          )}
        />

        {selectedVendorGroup && (
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
              Pending Withdrawal Requests ({selectedVendorGroup.requests.length})
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {selectedVendorGroup.requests.map((req) => {
                const checked = !!selectedTxIds[req.transaction_id];
                return (
                  <Paper
                    key={req.transaction_id}
                    variant="outlined"
                    onClick={() => handleToggleRequest(req.transaction_id)}
                    sx={{
                      p: { xs: 1.25, sm: 1.4 },
                      borderRadius: '12px',
                      cursor: 'pointer',
                      borderColor: checked ? '#0a2558' : '#e2e8f0',
                      borderWidth: checked ? '1.5px' : '1px',
                      bgcolor: checked ? '#f8fafc' : '#ffffff',
                      display: 'flex',
                      flexDirection: { xs: 'column', sm: 'row' },
                      alignItems: { xs: 'stretch', sm: 'center' },
                      justifyContent: 'space-between',
                      gap: { xs: 1, sm: 1.5 },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, minWidth: 0, flex: 1 }}>
                      <Checkbox checked={checked} size="small" sx={{ p: 0.4, mt: 0.2 }} />
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.8, flexWrap: 'wrap' }}>
                          <Chip
                            label={req.walletLabel}
                            size="small"
                            sx={{
                              bgcolor: req.walletBg,
                              color: req.walletColor,
                              fontWeight: 700,
                              fontSize: '0.72rem',
                              height: 22,
                            }}
                          />
                          <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
                            {getFormattedDate(req.date)}
                          </Typography>
                        </Box>
                        <Typography
                          variant="caption"
                          sx={{
                            color: '#475569',
                            fontFamily: 'monospace',
                            display: 'block',
                            mt: 0.4,
                            fontSize: '0.72rem',
                            wordBreak: 'break-all',
                          }}
                        >
                          {req.transaction_id}
                        </Typography>
                      </Box>
                    </Box>

                    <Box
                      sx={{
                        display: { xs: 'grid', sm: 'block' },
                        // gridTemplateColumns: { xs: 'repeat(3, 1fr)' },
                        gridTemplateColumns: { xs: 'repeat(2, 1fr)' },
                        gap: { xs: 0.75, sm: 0 },
                        pt: { xs: 0.85, sm: 0 },
                        borderTop: { xs: '1px dashed #e2e8f0', sm: 'none' },
                        textAlign: { xs: 'left', sm: 'right' },
                        flexShrink: 0,
                      }}
                    >
                      <Box sx={{ display: { xs: 'block', sm: 'inline' } }}>
                        <Typography variant="caption" sx={{ color: '#64748b', display: { xs: 'block', sm: 'none' }, fontSize: '0.68rem' }}>
                          Requested
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#0f172a', fontSize: { xs: '0.82rem', sm: '0.875rem' }, whiteSpace: 'nowrap' }}>
                          {isMobile ? `₹${req.gross.toLocaleString('en-IN')}` : `Requested: ₹${req.gross.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                        </Typography>
                      </Box>

                      {/* 5% deduction temporarily disabled
                      <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
                        <Typography variant="caption" sx={{ color: '#64748b', display: 'block', fontSize: '0.68rem' }}>
                          5% Ded.
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#dc2626', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                          -₹{req.deduction.toFixed(2)}
                        </Typography>
                      </Box>
                      */}

                      <Box sx={{ display: { xs: 'block', sm: 'none' }, textAlign: 'right' }}>
                        <Typography variant="caption" sx={{ color: '#64748b', display: 'block', fontSize: '0.68rem' }}>
                          Net
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#15803d', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                          ₹{req.net.toFixed(2)}
                        </Typography>
                      </Box>

                      <Typography variant="caption" sx={{ color: '#64748b', display: { xs: 'none', sm: 'block' } }}>
                        {/* Auto Deduction (5%): -₹{req.deduction.toFixed(2)} •{' '} */}
                        <strong style={{ color: '#15803d' }}>Net: ₹{req.net.toFixed(2)}</strong>
                      </Typography>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          </Box>
        )}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
          <FormControl size="small">
            <InputLabel>Payment Mode</InputLabel>
            <Select
              value={paymentMode}
              label="Payment Mode"
              onChange={(e) => setPaymentMode(e.target.value as any)}
            >
              <MenuItem value="Manual">Manual</MenuItem>
              <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
              <MenuItem value="UPI">UPI</MenuItem>
              <MenuItem value="Cashfree">Cashfree</MenuItem>
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="Remarks (Optional)"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </Box>

        <FormControlLabel
          control={
            <Switch
              checked={processImmediately}
              onChange={(e) => setProcessImmediately(e.target.checked)}
            />
          }
          label={
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Process combined payout & complete {selectedRequests.length} individual wallet ledger entries
            </Typography>
          }
        />

        <Divider />

        <Paper
          elevation={0}
          sx={{
            p: 2,
            borderRadius: '12px',
            bgcolor: '#0a2558',
            color: '#fff',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)', fontWeight: 700 }}>
              {/* COMBINED NET PAYOUT (AUTO 5% DEDUCTION) */}
              COMBINED NET PAYOUT
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#4ade80' }}>
              ₹{totals.net.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)' }}>
              Requested: ₹{totals.gross.toFixed(2)} {/* • Auto Deduction: ₹{totals.deduction.toFixed(2)} */}
            </Typography>
          </Box>
          <Chip
            icon={<CallSplitIcon sx={{ color: '#fff !important' }} />}
            label={`${selectedRequests.length} Split Ledger Entries`}
            sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: '#fff', fontWeight: 700 }}
          />
        </Paper>

        {validationError && (
          <Typography variant="body2" color="error" sx={{ fontWeight: 600 }}>
            {validationError}
          </Typography>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          gap: 1,
        }}
      >
        <Button
          onClick={handleResetAndClose}
          color="inherit"
          fullWidth={isMobile}
          sx={{ textTransform: 'none', fontWeight: 700, m: '0 !important' }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          fullWidth={isMobile}
          onClick={handleSubmit}
          disabled={createCombinedPayout.isPending || selectedRequests.length === 0}
          sx={{
            bgcolor: '#0a2558',
            textTransform: 'none',
            fontWeight: 700,
            px: 3,
            whiteSpace: 'nowrap',
            m: '0 !important',
          }}
        >
          {createCombinedPayout.isPending ? (
            <CircularProgress size={20} color="inherit" />
          ) : processImmediately ? (
            'Process & Split Payout'
          ) : (
            'Create Pending Batch'
          )}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CombinedPayoutDialog;
