import React, { useContext, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Chip
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AutoGraphIcon from '@mui/icons-material/AutoGraph';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import UserContext from '../../../context/user/userContext';
import { useGetWalletOverview } from '../../../api/Memeber';
import { useGetMemberAddOns } from '../../../api/Packages';
import IncomeOverviewDialog from './IncomeOverviewDialog';

const ProductsContainer: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useContext(UserContext);
  const memberId = user?.Member_id || '';
  const [incomeOverviewOpen, setIncomeOverviewOpen] = useState(false);

  const { data: walletOverview } = useGetWalletOverview(memberId);
  const { data: memberAddons } = useGetMemberAddOns(memberId);

  // Most recent vendor package amount
  const getMostRecentPackageAmount = (): number => {
    if (Array.isArray(memberAddons) && memberAddons.length > 0) {
      const sorted = [...memberAddons].sort((a: any, b: any) => {
        const dateA = new Date(a.createdAt || a.roi_start_date || a.date || 0).getTime();
        const dateB = new Date(b.createdAt || b.roi_start_date || b.date || 0).getTime();
        return dateB - dateA;
      });
      const topAmount = Number(sorted[0]?.amount || sorted[0]?.requested_amount || 0);
      if (topAmount > 0) return topAmount;
    }
    return Number(walletOverview?.primaryPackage ?? user?.package_value ?? 0);
  };

  const recentPackageAmount = getMostRecentPackageAmount();
  const isPackageActive = recentPackageAmount > 0;

  return (
    <Box sx={{ mb: 3.5, width: '100%' }}>
      {/* ── COMPACT VENDOR PACKAGE BAR (CARDS REMOVED, SHOWN ON SEPARATE PAGE) ── */}
      <Box sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'stretch', sm: 'center' },
        gap: { xs: 1.5, sm: 2 },
        p: { xs: 1.8, sm: 2.8 },
        bgcolor: '#FFFFFF',
        borderRadius: { xs: '18px', sm: '20px' },
        border: '1.5px solid #FED7AA',
        boxShadow: '0 4px 18px rgba(254, 128, 1, 0.06)'
      }}>
        {/* Left Side: Icon & Title */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{
            width: 44,
            height: 44,
            borderRadius: '14px',
            bgcolor: '#FFF7ED',
            border: '1.5px solid #FED7AA',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <AccountBalanceWalletIcon sx={{ fontSize: 24, color: '#FE8001' }} />
          </Box>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h6" sx={{ color: '#1F333B', fontWeight: 900, fontSize: { xs: '1.05rem', sm: '1.2rem' }, lineHeight: 1.2 }}>
                Vendor Package
              </Typography>
              {isPackageActive && (
                <Chip
                  icon={<CheckCircleIcon sx={{ fontSize: '13px !important', color: '#059669' }} />}
                  label="Activated"
                  size="small"
                  sx={{
                    bgcolor: '#ECFDF5',
                    color: '#059669',
                    border: '1px solid #A7F3D0',
                    fontWeight: 800,
                    fontSize: '0.68rem',
                    height: '22px'
                  }}
                />
              )}
            </Box>
            <Typography variant="caption" sx={{ color: '#7A5060', fontWeight: 600, display: 'block', mt: 0.3 }}>
              {isPackageActive
                ? 'Your vendor package is activated and active'
                : 'Choose a package plan to activate your store and earnings'}
            </Typography>
          </Box>
        </Box>

        {/* Right Side: Vendor Pkg Box & Select Button (Aligned together) */}
        <Box sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: { xs: 'stretch', sm: 'flex-end' },
          gap: 1,
          flexShrink: 0
        }}>
          {/* Vendor Pkg Box */}
          <Box sx={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            bgcolor: isPackageActive ? 'rgba(5, 150, 105, 0.06)' : '#FFFDF9',
            px: 2,
            py: 0.8,
            borderRadius: '14px',
            border: isPackageActive ? '1.5px solid rgba(5, 150, 105, 0.3)' : '1.5px solid #FED7AA',
            boxShadow: '0 2px 8px rgba(254, 128, 1, 0.06)',
            width: { xs: '100%', sm: isPackageActive ? '290px' : '190px' }
          }}>
            <Typography variant="caption" sx={{ color: isPackageActive ? '#059669' : '#7A5060', fontWeight: 700 }}>
              Vendor Pkg:
            </Typography>
            <Typography variant="body2" sx={{ color: isPackageActive ? '#059669' : '#FE8001', fontWeight: 900 }}>
              ₹{recentPackageAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Box>

          {/* Action Icons: Compact distinct-color icon tiles (responsive) */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: { xs: 'space-evenly', sm: 'flex-end' },
              gap: { xs: 2, sm: 2.5 },
              width: { xs: '100%', sm: '290px' },
              pt: 0.4,
            }}
          >
            {!isPackageActive ? (
              <Button
                variant="contained"
                onClick={() => navigate('/user/packages')}
                sx={{
                  background: 'linear-gradient(135deg, #FE8001 0%, #FFA033 100%)',
                  color: '#FFFFFF',
                  borderRadius: '12px',
                  fontWeight: 800,
                  fontSize: '0.84rem',
                  textTransform: 'none',
                  py: 0.75,
                  px: 2.5,
                  flex: 1,
                  boxShadow: '0 4px 12px rgba(254, 128, 1, 0.28)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #E06F00 0%, #FE8001 100%)',
                    transform: 'translateY(-1px)',
                    boxShadow: '0 6px 16px rgba(254, 128, 1, 0.4)'
                  },
                  transition: 'all 0.2s ease'
                }}
              >
                Select
              </Button>
            ) : (
              <Box
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/user/earnings/package-detail?package=${recentPackageAmount}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/user/earnings/package-detail?package=${recentPackageAmount}`);
                  }
                }}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 0.45,
                  cursor: 'pointer',
                  '&:hover .icon-badge': {
                    transform: 'translateY(-2px) scale(1.04)',
                    boxShadow: '0 6px 14px rgba(67, 56, 202, 0.22)',
                  },
                }}
              >
                <Box
                  className="icon-badge"
                  sx={{
                    width: { xs: 38, sm: 40 },
                    height: { xs: 38, sm: 40 },
                    borderRadius: '12px',
                    background: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
                    border: '1.5px solid #C7D2FE',
                    color: '#4338CA',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <VisibilityOutlinedIcon sx={{ fontSize: 19 }} />
                </Box>
                <Typography variant="caption" noWrap sx={{ color: '#4338CA', fontWeight: 800, fontSize: '0.7rem', lineHeight: 1.1 }}>
                  View Plan
                </Typography>
              </Box>
            )}

            {/* Income Overview Icon Tile (Emerald-Teal) */}
            <Box
              role="button"
              tabIndex={0}
              onClick={() => setIncomeOverviewOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIncomeOverviewOpen(true);
                }
              }}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0.45,
                cursor: 'pointer',
                '&:hover .icon-badge': {
                  transform: 'translateY(-2px) scale(1.04)',
                  boxShadow: '0 6px 14px rgba(124, 58, 237, 0.22)',
                },
              }}
            >
              <Box
                className="icon-badge"
                sx={{
                  width: { xs: 38, sm: 40 },
                  height: { xs: 38, sm: 40 },
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)',
                  border: '1.5px solid #DDD6FE',
                  color: '#7C3AED',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s ease',
                }}
              >
                <AutoGraphIcon sx={{ fontSize: 19 }} />
              </Box>
              <Typography variant="caption" noWrap sx={{ color: '#6D28D9', fontWeight: 800, fontSize: '0.7rem', lineHeight: 1.1 }}>
                Income Overview
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      <IncomeOverviewDialog
        open={incomeOverviewOpen}
        onClose={() => setIncomeOverviewOpen(false)}
      />
    </Box>
  );
};

export default ProductsContainer;
