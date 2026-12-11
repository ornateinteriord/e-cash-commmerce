import React from 'react';
import {
  Box,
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

interface IncomeOverviewDialogProps {
  open: boolean;
  onClose: () => void;
}

interface IncomeLevelRow {
  level: number;
  rate: string;
  members: number;
  oneTimeIncome: number;
  dailyLevelRoi: number;
  perDay: number;
  total: number;
}

const INCOME_OVERVIEW_ROWS: IncomeLevelRow[] = [
  { level: 1, rate: '5%', members: 10, oneTimeIncome: 5000, dailyLevelRoi: 1000, perDay: 800, total: 6800 },
  { level: 2, rate: '2%', members: 100, oneTimeIncome: 20000, dailyLevelRoi: 10000, perDay: 1200, total: 31200 },
  { level: 3, rate: '0.50%', members: 1000, oneTimeIncome: 100000, dailyLevelRoi: 100000, perDay: 16000, total: 216000 },
  { level: 4, rate: '0.50%', members: 10000, oneTimeIncome: 200000, dailyLevelRoi: 1000000, perDay: 18000, total: 1218000 },
  { level: 5, rate: '0.50%', members: 100000, oneTimeIncome: 600000, dailyLevelRoi: 10000000, perDay: 24000, total: 10624000 },
  { level: 6, rate: '0.20%', members: 100000, oneTimeIncome: 1200000, dailyLevelRoi: 10000000, perDay: 48000, total: 11248000 },
  { level: 7, rate: '0.20%', members: 200000, oneTimeIncome: 1400000, dailyLevelRoi: 20000000, perDay: 65000, total: 20165000 },
  { level: 8, rate: '0.25%', members: 500000, oneTimeIncome: 12500000, dailyLevelRoi: 50000000, perDay: 118000, total: 62618000 },
  { level: 9, rate: '0.25%', members: 800000, oneTimeIncome: 20000000, dailyLevelRoi: 80000000, perDay: 180000, total: 100180000 },
  { level: 10, rate: '0.25%', members: 1200000, oneTimeIncome: 30000000, dailyLevelRoi: 120000000, perDay: 270000, total: 150270000 },
];

const formatINR = (val: number) => `₹${val.toLocaleString('en-IN')}`;

const IncomeOverviewDialog: React.FC<IncomeOverviewDialogProps> = ({ open, onClose }) => {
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
          <Table size="small" sx={{ minWidth: { xs: 540, sm: '100%' } }}>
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
              {INCOME_OVERVIEW_ROWS.map((row, rowIdx) => {
                const isLast = rowIdx === INCOME_OVERVIEW_ROWS.length - 1;
                return (
                  <TableRow key={row.level}>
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
                        borderBottom: isLast ? 'none' : '1px solid #FED7AA',
                        width: { xs: '44px', sm: '68px' },
                      }}
                    >
                      {row.level}
                    </TableCell>

                    {/* Commission Rate */}
                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: '#FFFFFF',
                        color: '#0B0B0D',
                        fontWeight: 800,
                        fontSize: { xs: '0.72rem', sm: '0.86rem' },
                        py: { xs: 0.7, sm: 0.9 },
                        px: { xs: 0.7, sm: 1.2 },
                        borderRight: '1px solid #CBD5E1',
                        borderBottom: isLast ? 'none' : '1px solid #CBD5E1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.rate}
                    </TableCell>

                    {/* Active Members */}
                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: '#FFFFFF',
                        color: '#0B0B0D',
                        fontWeight: 700,
                        fontSize: { xs: '0.72rem', sm: '0.86rem' },
                        py: { xs: 0.7, sm: 0.9 },
                        px: { xs: 0.7, sm: 1.2 },
                        borderRight: '1px solid #CBD5E1',
                        borderBottom: isLast ? 'none' : '1px solid #CBD5E1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.members.toLocaleString('en-IN')}
                    </TableCell>

                    {/* One-Time Income */}
                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: '#FFFFFF',
                        color: '#0B0B0D',
                        fontWeight: 700,
                        fontSize: { xs: '0.72rem', sm: '0.86rem' },
                        py: { xs: 0.7, sm: 0.9 },
                        px: { xs: 0.7, sm: 1.2 },
                        borderRight: '1px solid #CBD5E1',
                        borderBottom: isLast ? 'none' : '1px solid #CBD5E1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatINR(row.oneTimeIncome)}
                    </TableCell>

                    {/* Daily Level ROI */}
                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: '#FFFFFF',
                        color: '#0B0B0D',
                        fontWeight: 700,
                        fontSize: { xs: '0.72rem', sm: '0.86rem' },
                        py: { xs: 0.7, sm: 0.9 },
                        px: { xs: 0.7, sm: 1.2 },
                        borderRight: '1px solid #CBD5E1',
                        borderBottom: isLast ? 'none' : '1px solid #CBD5E1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatINR(row.dailyLevelRoi)}
                    </TableCell>

                    {/* Per Day */}
                    <TableCell
                      align="center"
                      sx={{
                        bgcolor: '#FFFFFF',
                        color: '#0B0B0D',
                        fontWeight: 700,
                        fontSize: { xs: '0.72rem', sm: '0.86rem' },
                        py: { xs: 0.7, sm: 0.9 },
                        px: { xs: 0.7, sm: 1.2 },
                        borderRight: '1px solid #CBD5E1',
                        borderBottom: isLast ? 'none' : '1px solid #CBD5E1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatINR(row.perDay)}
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
                        borderBottom: isLast ? 'none' : '1px solid #FDBA74',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatINR(row.total)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>
    </Dialog>
  );
};

export default IncomeOverviewDialog;
