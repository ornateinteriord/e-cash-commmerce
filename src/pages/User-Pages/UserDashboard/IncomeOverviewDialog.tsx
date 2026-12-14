import React, { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogContent,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import { useGetDownlineHierarchy } from '../../../api/Memeber';

interface IncomeOverviewDialogProps {
  open: boolean;
  onClose: () => void;
}

interface HierarchyUserNode {
  user_name: string;
  member_id: string;
  member_code?: string;
  original_investment: number;
  current_package_amount: number;
  earned_commission?: number;
  daily_roi_rate?: number;
  earned_roi?: number;
  roi_payout_count?: number;
  roi_target_days?: number;
  user_level: number;
  hierarchy_level: number;
  status: string;
}

interface HierarchyLevelGroup {
  level: number;
  total_users: number;
  active_users: number;
  total_original_investment: number;
  total_earned_commission?: number;
  total_earned_roi?: number;
  total_daily_roi?: number;
  users: HierarchyUserNode[];
}

const LEVEL_RATES: Record<number, { label: string; rate: number }> = {
  1: { label: '5%', rate: 5 },
  2: { label: '2%', rate: 2 },
  3: { label: '0.50%', rate: 0.5 },
  4: { label: '0.50%', rate: 0.5 },
  5: { label: '0.50%', rate: 0.5 },
  6: { label: '0.25%', rate: 0.25 },
  7: { label: '0.25%', rate: 0.25 },
  8: { label: '0.25%', rate: 0.25 },
  9: { label: '0.25%', rate: 0.25 },
  10: { label: '0.25%', rate: 0.25 },
};

const formatINR = (val: number) => `₹${Math.round(val).toLocaleString('en-IN')}`;
const formatINRDecimal = (val: number) =>
  `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const getStatusBadge = (status: string) => {
  const s = String(status || '').toLowerCase();
  if (s === 'active') return { bgcolor: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0' };
  if (s === 'pending') return { bgcolor: '#FFFBEB', color: '#D97706', border: '1px solid #FDE68A' };
  return { bgcolor: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' };
};

const IncomeOverviewDialog: React.FC<IncomeOverviewDialogProps> = ({ open, onClose }) => {
  const { data, isLoading, isError, error } = useGetDownlineHierarchy(open);
  const [expandedLevel, setExpandedLevel] = useState<number | null>(null);
  const [dropdownPage, setDropdownPage] = useState<number>(1);
  const DROPDOWN_PAGE_SIZE = 4;

  const levelMap = useMemo(() => {
    const map = new Map<number, HierarchyLevelGroup>();
    const rawLevels: HierarchyLevelGroup[] = Array.isArray(data?.levels) ? data.levels : [];
    for (const lvl of rawLevels) {
      map.set(lvl.level, lvl);
    }
    return map;
  }, [data]);

  const rows = useMemo(() => {
    return Array.from({ length: 10 }, (_, idx) => {
      const level = idx + 1;
      const rateInfo = LEVEL_RATES[level];
      const lvlData = levelMap.get(level);
      const users = lvlData?.users || [];
      const activeMembers = lvlData?.active_users || 0;
      const totalOriginalInvestment = lvlData?.total_original_investment || 0;

      const oneTimeIncome = (totalOriginalInvestment * rateInfo.rate) / 100;
      const perDay = (totalOriginalInvestment * 0.005 * rateInfo.rate) / 100;
      const dailyLevelRoi = perDay * 100;
      const total = oneTimeIncome + dailyLevelRoi;

      return {
        level,
        rateLabel: rateInfo.label,
        activeMembers,
        totalUsers: users.length,
        oneTimeIncome,
        dailyLevelRoi,
        perDay,
        total,
        totalOriginalInvestment,
        totalEarnedCommission: lvlData?.total_earned_commission || 0,
        totalEarnedRoi: lvlData?.total_earned_roi || 0,
        users,
      };
    });
  }, [levelMap]);

  const toggleRow = (level: number) => {
    setExpandedLevel((prev) => (prev === level ? null : level));
    setDropdownPage(1);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: { xs: '14px', sm: '20px' },
          border: '2px solid #0B0B0D',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
          bgcolor: '#FFFFFF',
          m: { xs: 1, sm: 2 },
          width: { xs: 'calc(100% - 16px)', sm: '100%' },
        },
      }}
    >
      {/* Top Dark Banner matching "Active Member Level Income Chart" */}
      <Box
        sx={{
          bgcolor: '#0B0B0D',
          px: { xs: 1.2, sm: 2.5 },
          py: { xs: 1.1, sm: 1.5 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '2px solid #EA580C',
        }}
      >
        {/* Left Diagonal Accent Stripes */}
        <Box
          sx={{
            display: 'flex',
            gap: { xs: 0.4, sm: 0.7 },
            alignItems: 'center',
            pl: { xs: 0.2, sm: 0.5 },
          }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <Box
              key={i}
              sx={{
                width: { xs: 4, sm: 6 },
                height: { xs: 14, sm: 20 },
                bgcolor: '#F97316',
                transform: 'skewX(-24deg)',
                borderRadius: '1px',
              }}
            />
          ))}
        </Box>

        {/* Centered Title */}
        <Typography
          variant="h6"
          sx={{
            fontWeight: 900,
            fontSize: { xs: '0.88rem', sm: '1.35rem' },
            letterSpacing: '-0.2px',
            textAlign: 'center',
            flex: 1,
            color: '#FFFFFF',
            px: 1,
          }}
        >
          Active Member{' '}
          <Box component="span" sx={{ color: '#F97316' }}>
            Level Income Chart
          </Box>
        </Typography>

        {/* Right Diagonal Accent Stripes + Close Button */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.8, sm: 1.2 } }}>
          <Box
            sx={{
              display: 'flex',
              gap: { xs: 0.4, sm: 0.7 },
              alignItems: 'center',
            }}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <Box
                key={i}
                sx={{
                  width: { xs: 4, sm: 6 },
                  height: { xs: 14, sm: 20 },
                  bgcolor: '#F97316',
                  transform: 'skewX(-24deg)',
                  borderRadius: '1px',
                }}
              />
            ))}
          </Box>
          <IconButton
            size="small"
            onClick={onClose}
            sx={{
              bgcolor: 'rgba(255, 255, 255, 0.12)',
              color: '#FFFFFF',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              p: { xs: 0.4, sm: 0.6 },
              '&:hover': { bgcolor: '#EA580C', borderColor: '#EA580C' },
            }}
          >
            <CloseIcon sx={{ fontSize: { xs: 16, sm: 18 } }} />
          </IconButton>
        </Box>
      </Box>

      <DialogContent sx={{ p: { xs: 0.8, sm: 1.5 }, bgcolor: '#FFFFFF' }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 5, gap: 1.2 }}>
            <CircularProgress size={32} sx={{ color: '#EA580C' }} />
            <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700 }}>
              Loading level income &amp; downline details...
            </Typography>
          </Box>
        ) : isError ? (
          <Alert severity="error" sx={{ borderRadius: '10px' }}>
            {error instanceof Error ? error.message : 'Failed to load downline details.'}
          </Alert>
        ) : (
          <TableContainer
            component={Paper}
            elevation={0}
            sx={{
              borderRadius: { xs: '8px', sm: '12px' },
              border: '1.5px solid #0B0B0D',
              overflowX: 'auto',
              WebkitOverflowScrolling: 'touch',
              bgcolor: '#FFFFFF',
            }}
          >
            <Table size="small" sx={{ minWidth: { xs: 560, sm: '100%' } }}>
              <TableHead>
                <TableRow sx={{ bgcolor: '#0B0B0D' }}>
                  {[
                    'Level',
                    'Commission Rate',
                    'Active Members',
                    'One-Time Income',
                    'Daily Level ROI',
                    'Per Day',
                    'Total',
                  ].map((head, idx) => (
                    <TableCell
                      key={head}
                      align="center"
                      sx={{
                        color: '#FFFFFF',
                        fontWeight: 800,
                        fontSize: { xs: '0.68rem', sm: '0.78rem' },
                        lineHeight: 1.2,
                        py: { xs: 0.9, sm: 1.15 },
                        px: { xs: 0.7, sm: 1.2 },
                        borderBottom: '1.5px solid #0B0B0D',
                        borderRight: idx < 6 ? '1px solid #334155' : 'none',
                        whiteSpace: 'normal',
                      }}
                    >
                      {head}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row, rowIdx) => {
                  const isLast = rowIdx === rows.length - 1;
                  const isOpen = expandedLevel === row.level;

                  return (
                    <React.Fragment key={row.level}>
                      <TableRow
                        onClick={() => toggleRow(row.level)}
                        sx={{
                          cursor: 'pointer',
                          '&:hover td:not(:first-of-type):not(:last-of-type)': {
                            bgcolor: '#FFF7ED',
                          },
                        }}
                      >
                        {/* Level Column - Solid Orange */}
                        <TableCell
                          align="center"
                          sx={{
                            background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                            color: '#FFFFFF',
                            fontWeight: 900,
                            fontSize: { xs: '0.76rem', sm: '0.92rem' },
                            py: { xs: 0.7, sm: 0.9 },
                            px: { xs: 0.7, sm: 1.2 },
                            borderRight: '1px solid #CBD5E1',
                            borderBottom: isLast && !isOpen ? 'none' : '1px solid #FED7AA',
                            width: { xs: '52px', sm: '76px' },
                          }}
                        >
                          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.3 }}>
                            <span>{row.level}</span>
                            {isOpen ? (
                              <KeyboardArrowUpIcon sx={{ fontSize: 16 }} />
                            ) : (
                              <KeyboardArrowDownIcon sx={{ fontSize: 16 }} />
                            )}
                          </Box>
                        </TableCell>

                        {/* Commission Rate */}
                        <TableCell
                          align="center"
                          sx={{
                            bgcolor: isOpen ? '#FFF7ED' : '#FFFFFF',
                            color: '#0B0B0D',
                            fontWeight: 800,
                            fontSize: { xs: '0.72rem', sm: '0.86rem' },
                            py: { xs: 0.7, sm: 0.9 },
                            px: { xs: 0.7, sm: 1.2 },
                            borderRight: '1px solid #CBD5E1',
                            borderBottom: isLast && !isOpen ? 'none' : '1px solid #CBD5E1',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {row.rateLabel}
                        </TableCell>

                        {/* Active Members */}
                        <TableCell
                          align="center"
                          sx={{
                            bgcolor: isOpen ? '#FFF7ED' : '#FFFFFF',
                            color: '#0B0B0D',
                            fontWeight: 700,
                            fontSize: { xs: '0.72rem', sm: '0.86rem' },
                            py: { xs: 0.7, sm: 0.9 },
                            px: { xs: 0.7, sm: 1.2 },
                            borderRight: '1px solid #CBD5E1',
                            borderBottom: isLast && !isOpen ? 'none' : '1px solid #CBD5E1',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {row.activeMembers.toLocaleString('en-IN')}
                        </TableCell>

                        {/* One-Time Income */}
                        <TableCell
                          align="center"
                          sx={{
                            bgcolor: isOpen ? '#FFF7ED' : '#FFFFFF',
                            color: '#0B0B0D',
                            fontWeight: 700,
                            fontSize: { xs: '0.72rem', sm: '0.86rem' },
                            py: { xs: 0.7, sm: 0.9 },
                            px: { xs: 0.7, sm: 1.2 },
                            borderRight: '1px solid #CBD5E1',
                            borderBottom: isLast && !isOpen ? 'none' : '1px solid #CBD5E1',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatINRDecimal(row.oneTimeIncome)}
                        </TableCell>

                        {/* Daily Level ROI */}
                        <TableCell
                          align="center"
                          sx={{
                            bgcolor: isOpen ? '#FFF7ED' : '#FFFFFF',
                            color: '#0B0B0D',
                            fontWeight: 700,
                            fontSize: { xs: '0.72rem', sm: '0.86rem' },
                            py: { xs: 0.7, sm: 0.9 },
                            px: { xs: 0.7, sm: 1.2 },
                            borderRight: '1px solid #CBD5E1',
                            borderBottom: isLast && !isOpen ? 'none' : '1px solid #CBD5E1',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatINRDecimal(row.dailyLevelRoi)}
                        </TableCell>

                        {/* Per Day */}
                        <TableCell
                          align="center"
                          sx={{
                            bgcolor: isOpen ? '#FFF7ED' : '#FFFFFF',
                            color: '#0B0B0D',
                            fontWeight: 700,
                            fontSize: { xs: '0.72rem', sm: '0.86rem' },
                            py: { xs: 0.7, sm: 0.9 },
                            px: { xs: 0.7, sm: 1.2 },
                            borderRight: '1px solid #CBD5E1',
                            borderBottom: isLast && !isOpen ? 'none' : '1px solid #CBD5E1',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatINRDecimal(row.perDay)}
                        </TableCell>

                        {/* Total Column - Warm Peach Highlight */}
                        <TableCell
                          align="center"
                          sx={{
                            background: 'linear-gradient(135deg, #FED7AA 0%, #FDBA74 100%)',
                            color: '#0B0B0D',
                            fontWeight: 900,
                            fontSize: { xs: '0.74rem', sm: '0.88rem' },
                            py: { xs: 0.7, sm: 0.9 },
                            px: { xs: 0.8, sm: 1.4 },
                            borderBottom: isLast && !isOpen ? 'none' : '1px solid #FDBA74',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {formatINRDecimal(row.total)}
                        </TableCell>
                      </TableRow>

                      {/* Expandable Dropdown Row Details */}
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          sx={{
                            p: 0,
                            borderBottom: isOpen && !isLast ? '1.5px solid #0B0B0D' : 'none',
                            bgcolor: '#FFFBF5',
                          }}
                        >
                          <Collapse in={isOpen} timeout="auto" unmountOnExit>
                            <Box sx={{ p: { xs: 1.2, sm: 1.8 } }}>
                              <Box
                                sx={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  flexWrap: 'wrap',
                                  gap: 1,
                                  mb: 1.2,
                                }}
                              >
                                <Typography sx={{ fontWeight: 800, color: '#0B0B0D', fontSize: '0.84rem' }}>
                                  Level {row.level} Members ({row.totalUsers} Total • {row.activeMembers} Active)
                                </Typography>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                                  <Chip
                                    label={`Orig. Inv: ${formatINR(row.totalOriginalInvestment)}`}
                                    size="small"
                                    sx={{
                                      bgcolor: '#ECFDF5',
                                      color: '#059669',
                                      fontWeight: 800,
                                      fontSize: '0.72rem',
                                      border: '1px solid #A7F3D0',
                                    }}
                                  />
                                  <Chip
                                    label={`Comm: ${formatINRDecimal(row.totalEarnedCommission)}`}
                                    size="small"
                                    sx={{
                                      bgcolor: '#EFF6FF',
                                      color: '#1D4ED8',
                                      fontWeight: 800,
                                      fontSize: '0.72rem',
                                      border: '1px solid #BFDBFE',
                                    }}
                                  />
                                  <Chip
                                    label={`ROI Earned: ${formatINRDecimal(row.totalEarnedRoi)}`}
                                    size="small"
                                    sx={{
                                      bgcolor: '#FFF7ED',
                                      color: '#C2410C',
                                      fontWeight: 800,
                                      fontSize: '0.72rem',
                                      border: '1px solid #FED7AA',
                                    }}
                                  />
                                </Box>
                              </Box>

                              {row.users.length === 0 ? (
                                <Typography sx={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600, py: 1 }}>
                                  No referrals at Level {row.level} yet.
                                </Typography>
                              ) : (() => {
                                const totalPages = Math.ceil(row.users.length / DROPDOWN_PAGE_SIZE);
                                const safePage = Math.min(dropdownPage, totalPages);
                                const startIdx = (safePage - 1) * DROPDOWN_PAGE_SIZE;
                                const paginatedUsers = row.users.slice(startIdx, startIdx + DROPDOWN_PAGE_SIZE);

                                return (
                                  <>
                                    <Box
                                      sx={{
                                        display: 'grid',
                                        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
                                        gap: 1,
                                      }}
                                    >
                                      {paginatedUsers.map((u) => (
                                        <Paper
                                          key={`${row.level}-${u.member_id}`}
                                          elevation={0}
                                          sx={{
                                            p: 1.2,
                                            borderRadius: '10px',
                                            border: '1px solid #FED7AA',
                                            bgcolor: '#FFFFFF',
                                          }}
                                        >
                                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.6 }}>
                                            <Box sx={{ minWidth: 0 }}>
                                              <Typography sx={{ fontWeight: 800, color: '#1F333B', fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {u.user_name}
                                              </Typography>
                                              <Typography sx={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>
                                                ID: <strong>{u.member_id}</strong>
                                                {u.member_code && u.member_code !== u.member_id ? ` (${u.member_code})` : ''}
                                              </Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                                              <Chip
                                                label={`Lvl ${u.user_level}`}
                                                size="small"
                                                sx={{ height: 20, fontSize: '0.66rem', fontWeight: 800, bgcolor: '#EEF2FF', color: '#4338CA' }}
                                              />
                                              <Chip
                                                label={u.status}
                                                size="small"
                                                sx={{ height: 20, fontSize: '0.66rem', fontWeight: 800, ...getStatusBadge(u.status) }}
                                              />
                                            </Box>
                                          </Box>
                                          <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', pt: 0.5, borderTop: '1px solid #F1F5F9' }}>
                                            <Typography sx={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
                                              Orig. Inv: <strong style={{ color: '#059669' }}>{formatINR(u.original_investment)}</strong>
                                            </Typography>
                                            <Typography sx={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>
                                              Current Pkg: <strong style={{ color: '#EA580C' }}>{formatINR(u.current_package_amount)}</strong>
                                            </Typography>
                                          </Box>
                                          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.6, mt: 0.5, pt: 0.5, borderTop: '1px dashed #F1F5F9' }}>
                                            <Typography sx={{ fontSize: '0.71rem', color: '#64748B', fontWeight: 600 }}>
                                              Comm: <strong style={{ color: '#1D4ED8' }}>{formatINRDecimal(u.earned_commission || 0)}</strong>
                                            </Typography>
                                            <Typography sx={{ fontSize: '0.71rem', color: '#64748B', fontWeight: 600 }}>
                                              Daily ROI: <strong style={{ color: '#0284C7' }}>{formatINRDecimal(u.daily_roi_rate || 0)}/day</strong>
                                            </Typography>
                                            <Typography sx={{ fontSize: '0.71rem', color: '#64748B', fontWeight: 600 }}>
                                              ROI Earned: <strong style={{ color: '#059669' }}>{formatINRDecimal(u.earned_roi || 0)}</strong>
                                              {(u.roi_payout_count || 0) > 0 ? ` (${u.roi_payout_count}/${u.roi_target_days || 100})` : ''}
                                            </Typography>
                                          </Box>
                                        </Paper>
                                      ))}
                                    </Box>

                                    {row.users.length > DROPDOWN_PAGE_SIZE && (
                                      <Box
                                        sx={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'flex-start',
                                          gap: 1.5,
                                          mt: 1.2,
                                          pt: 1,
                                          borderTop: '1px solid #FED7AA',
                                        }}
                                      >
                                        <Button
                                          size="small"
                                          variant="outlined"
                                          disabled={safePage <= 1}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setDropdownPage((p) => Math.max(1, p - 1));
                                          }}
                                          sx={{
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.74rem',
                                            borderRadius: '8px',
                                            borderColor: '#FED7AA',
                                            color: '#EA580C',
                                            py: 0.3,
                                            px: 1.4,
                                          }}
                                        >
                                          Previous
                                        </Button>
                                        <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>
                                          Page {safePage} of {totalPages}
                                        </Typography>
                                        <Button
                                          size="small"
                                          variant="contained"
                                          disabled={safePage >= totalPages}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setDropdownPage((p) => Math.min(totalPages, p + 1));
                                          }}
                                          sx={{
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.74rem',
                                            borderRadius: '8px',
                                            bgcolor: '#EA580C',
                                            '&:hover': { bgcolor: '#C2410C' },
                                            py: 0.3,
                                            px: 1.4,
                                          }}
                                        >
                                          Next
                                        </Button>
                                      </Box>
                                    )}
                                  </>
                                );
                              })()}
                            </Box>
                          </Collapse>
                        </TableCell>
                      </TableRow>
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default IncomeOverviewDialog;
