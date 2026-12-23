import React from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  LinearProgress,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import StarIcon from '@mui/icons-material/Star';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { getFormattedDate } from '../../utils/common';
import { openVendorBondPrintWindow } from './VendorBondCertificate';

interface VendorBondPackagesDialogProps {
  open: boolean;
  onClose: () => void;
  vendor: any;
  addons: any[];
  isLoading?: boolean;
}

const VendorBondPackagesDialog: React.FC<VendorBondPackagesDialogProps> = ({
  open,
  onClose,
  vendor,
  addons = [],
  isLoading = false,
}) => {
  const primaryAmount = Number(vendor?.package_value || vendor?.amount || 0);

  const cards = React.useMemo(() => {
    const list: Array<{
      key: string;
      label: string;
      isPrimary: boolean;
      amount: number;
      dailyRoi: number;
      payoutCount: number;
      payoutTarget: number;
      status: string;
      startDate: string;
      refCode: string;
      packageIdForBond: string;
    }> = [];

    if (primaryAmount > 0) {
      const target = Math.max(Number(vendor?.roi_payout_target || 400), 1);
      const count = Number(vendor?.roi_payout_count || 0);
      list.push({
        key: 'primary',
        label: 'PRIMARY PACKAGE',
        isPrimary: true,
        amount: primaryAmount,
        dailyRoi: Math.round(primaryAmount * 0.005 * 100) / 100,
        payoutCount: count,
        payoutTarget: target,
        status: String(vendor?.roi_status || (count >= target ? 'Completed' : 'Active')),
        startDate: String(vendor?.roi_start_date || vendor?.Date_of_joining || vendor?.createdAt || ''),
        refCode: '#PRIMARY',
        packageIdForBond: String(vendor?.account_number || vendor?.Member_id || vendor?.member_code || 'PRIMARY'),
      });
    }

    (addons || []).forEach((addon: any, idx: number) => {
      const amt = Number(addon?.amount || 0);
      if (amt <= 0) return;
      const target = Math.max(Number(addon?.roi_payout_target || 400), 1);
      const count = Number(addon?.roi_payout_count || 0);
      const pkgId = String(addon?.package_id || addon?.request_id || `ADDON-${idx + 1}`);
      list.push({
        key: String(addon?._id || pkgId),
        label: `ADD-ON PACKAGE #${idx + 1}`,
        isPrimary: false,
        amount: amt,
        dailyRoi: Math.round(amt * 0.005 * 100) / 100,
        payoutCount: count,
        payoutTarget: target,
        status: String(addon?.roi_status || (count >= target ? 'Completed' : 'Active')),
        startDate: String(addon?.roi_start_date || addon?.approved_at || addon?.createdAt || ''),
        refCode: `#${pkgId}`,
        packageIdForBond: pkgId,
      });
    });

    return list;
  }, [vendor, addons, primaryAmount]);

  const totalAmount = cards.reduce((sum, c) => sum + c.amount, 0);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '18px',
          backgroundColor: '#f8fafc',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          px: { xs: 2, sm: 3 },
          py: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #FE8001 0%, #EA580C 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              flexShrink: 0,
            }}
          >
            <WorkspacePremiumIcon fontSize="small" />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#0a2558', fontSize: { xs: '1rem', sm: '1.15rem' }, lineHeight: 1.2 }}>
              FD Bond Certificates — {vendor?.Name || vendor?.name || 'Vendor'}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600 }}>
              Code: {vendor?.member_code || '-'} | Total Packages: {cards.length} (₹{totalAmount.toLocaleString('en-IN')})
            </Typography>
          </Box>
        </Box>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress sx={{ color: '#FE8001' }} />
          </Box>
        ) : cards.length === 0 ? (
          <Typography variant="body2" sx={{ textAlign: 'center', color: '#64748b', py: 5 }}>
            No active primary or add-on packages found for this vendor.
          </Typography>
        ) : (
          <Grid container spacing={2.2}>
            {cards.map((card) => {
              const pct = Math.min(100, Math.round((card.payoutCount / card.payoutTarget) * 100));
              const isCompleted = card.status.toLowerCase() === 'completed';

              return (
                <Grid item xs={12} sm={6} md={4} key={card.key}>
                  <Box
                    sx={{
                      backgroundColor: '#ffffff',
                      borderRadius: '14px',
                      border: card.isPrimary ? '2px solid #0a2558' : '1.5px solid #e2e8f0',
                      p: 2.2,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: card.isPrimary
                        ? '0 6px 20px rgba(10, 37, 88, 0.08)'
                        : '0 2px 10px rgba(15, 23, 42, 0.04)',
                      transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                      '&:hover': {
                        boxShadow: '0 8px 24px rgba(10, 37, 88, 0.12)',
                      },
                    }}
                  >
                    <Box>
                      {/* Top Header Row */}
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.75 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                          {card.isPrimary ? (
                            <StarIcon sx={{ fontSize: 15, color: '#FE8001' }} />
                          ) : (
                            <AccountBalanceWalletIcon sx={{ fontSize: 15, color: '#64748b' }} />
                          )}
                          <Typography
                            variant="caption"
                            sx={{
                              fontWeight: 800,
                              letterSpacing: '0.4px',
                              color: card.isPrimary ? '#0a2558' : '#64748b',
                              fontSize: '0.72rem',
                            }}
                          >
                            {card.label}
                          </Typography>
                        </Box>

                        <Chip
                          label={card.status}
                          size="small"
                          sx={{
                            height: 22,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            backgroundColor: isCompleted ? '#f1f5f9' : '#dcfce7',
                            color: isCompleted ? '#475569' : '#15803d',
                            border: isCompleted ? '1px solid #e2e8f0' : '1px solid #bbf7d0',
                          }}
                        />
                      </Box>

                      {/* Package Amount */}
                      <Typography
                        variant="h5"
                        sx={{
                          fontWeight: 800,
                          color: '#0a2558',
                          fontSize: '1.45rem',
                          mb: 1.5,
                          pb: 1.25,
                          borderBottom: '1px solid #f1f5f9',
                        }}
                      >
                        ₹{card.amount.toLocaleString('en-IN')}
                      </Typography>

                      {/* Daily ROI */}
                      <Box sx={{ mb: 1.5 }}>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>
                          Daily ROI (0.50%)
                        </Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#FE8001', fontSize: '1.05rem' }}>
                          ₹{card.dailyRoi.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </Typography>
                      </Box>

                      {/* Progress */}
                      <Box sx={{ mb: 1.8 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
                          <Typography variant="caption" sx={{ color: '#475569', fontWeight: 600 }}>
                            Day {card.payoutCount} of {card.payoutTarget}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#0a2558', fontWeight: 700 }}>
                            {pct}%
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            height: 6,
                            borderRadius: 4,
                            backgroundColor: '#e2e8f0',
                            '& .MuiLinearProgress-bar': {
                              borderRadius: 4,
                              background: card.isPrimary
                                ? 'linear-gradient(90deg, #0a2558 0%, #FE8001 100%)'
                                : 'linear-gradient(90deg, #0a2558 0%, #1e3a8a 100%)',
                            },
                          }}
                        />
                      </Box>
                    </Box>

                    <Box>
                      {/* Download Bond Certificate Button */}
                      <Button
                        fullWidth
                        variant="outlined"
                        size="small"
                        startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
                        onClick={() =>
                          openVendorBondPrintWindow(vendor, {
                            amount: card.amount,
                            packageId: card.packageIdForBond,
                            commencementDate: card.startDate,
                          })
                        }
                        sx={{
                          borderColor: '#0a2558',
                          color: '#0a2558',
                          fontWeight: 700,
                          textTransform: 'none',
                          borderRadius: '8px',
                          py: 0.75,
                          fontSize: '0.8rem',
                          '&:hover': {
                            borderColor: '#FE8001',
                            backgroundColor: 'rgba(254, 128, 1, 0.08)',
                            color: '#EA580C',
                          },
                        }}
                      >
                        Download Bond Certificate
                      </Button>

                      {/* Footer Metadata */}
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          mt: 1.4,
                          pt: 1,
                          borderTop: '1px dashed #e2e8f0',
                          gap: 1,
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#94a3b8' }}>
                          <CalendarTodayIcon sx={{ fontSize: 12 }} />
                          <Typography variant="caption" sx={{ fontSize: '0.72rem', color: '#64748b' }}>
                            {card.startDate ? getFormattedDate(card.startDate) : '-'}
                          </Typography>
                        </Box>
                        <Typography
                          variant="caption"
                          sx={{
                            fontSize: '0.7rem',
                            color: '#94a3b8',
                            fontFamily: 'monospace',
                            maxWidth: '55%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={card.refCode}
                        >
                          {card.refCode}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default VendorBondPackagesDialog;
