import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Autocomplete,
  IconButton,
} from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import CloseIcon from '@mui/icons-material/Close';
import { toast } from 'react-toastify';
import { useQueryClient } from '@tanstack/react-query';
import { useGetAllMembersDetails } from '../../../api/Admin';
import { useBuyPackageDirectlyMutation } from '../../../api/Packages';
import { PACKAGES } from '../../User-Pages/UserDashboard/UserPackagesPage';

interface AdminDirectAddOnDialogProps {
  open: boolean;
  onClose: () => void;
  initialVendor?: any;
}

const AdminDirectAddOnDialog: React.FC<AdminDirectAddOnDialogProps> = ({
  open,
  onClose,
  initialVendor = null,
}) => {
  const queryClient = useQueryClient();
  const { data: members = [], isLoading: isMembersLoading } = useGetAllMembersDetails();
  const { mutate: buyPackageDirectly, isPending: isBuyingDirect } = useBuyPackageDirectlyMutation();

  const [selectedMember, setSelectedMember] = useState<any>(initialVendor);
  const [selectedPkgAmount, setSelectedPkgAmount] = useState<string>('500000');
  const [customAmount, setCustomAmount] = useState<string>('');
  const [confirmStep, setConfirmStep] = useState<boolean>(false);

  const isCustomAmount = selectedPkgAmount === 'CUSTOM';
  const effectiveAmount = isCustomAmount ? Number(customAmount) : Number(selectedPkgAmount);

  useEffect(() => {
    if (open) {
      setSelectedMember(initialVendor || null);
      setSelectedPkgAmount('500000');
      setCustomAmount('');
      setConfirmStep(false);
    }
  }, [open, initialVendor]);

  const memberOptions = Array.isArray(members) ? members : [];

  const getMemberLabel = (m: any) => {
    if (!m) return '';
    const name = m.Name || m.name || 'Vendor';
    const code = m.member_code || m.memberCode || m.Vendor_id || m.vendor_id || m.Member_id || '';
    return code ? `${name} (${code})` : name;
  };

  const handleConfirmDirectBuy = () => {
    if (!selectedMember?.Member_id) {
      toast.error('Please select a valid vendor');
      return;
    }
    const amountNum = effectiveAmount;
    if (!amountNum || isNaN(amountNum) || amountNum < 100) {
      toast.error('Please enter a valid package amount (minimum ₹100)');
      return;
    }

    buyPackageDirectly(
      {
        member_id: selectedMember.Member_id,
        requested_amount: amountNum,
        admin_override: true,
      },
      {
        onSuccess: (res: any) => {
          if (res?.success) {
            queryClient.invalidateQueries({ queryKey: ['allMembers'] });
            queryClient.invalidateQueries({ queryKey: ['member-addons'] });
            setConfirmStep(false);
            onClose();
          }
        },
      }
    );
  };

  return (
    <Dialog
      open={open}
      onClose={() => !isBuyingDirect && onClose()}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: '16px' } }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pb: 1.5,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <AddShoppingCartIcon sx={{ color: '#0a2558' }} />
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#0a2558', fontSize: '1.08rem' }}>
            {confirmStep ? 'Confirm Add-On Purchase' : 'Direct Buy Add-On Package (Admin)'}
          </Typography>
        </Box>
        <IconButton
          size="small"
          onClick={() => !isBuyingDirect && onClose()}
          disabled={isBuyingDirect}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 2.5 }}>
        {confirmStep ? (
          <Typography variant="body2" sx={{ color: '#334155', py: 1 }}>
            Buy <strong>₹{(effectiveAmount || 0).toLocaleString('en-IN')}</strong> add-on package for{' '}
            <strong>{selectedMember?.Name || selectedMember?.name || 'Vendor'}</strong> (Vendor ID:{' '}
            <strong>{selectedMember?.member_code || selectedMember?.Vendor_id || selectedMember?.Member_id}</strong>, Member ID:{' '}
            <strong>{selectedMember?.Member_id}</strong>)?
          </Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mt: 0.5 }}>
            <Autocomplete
              fullWidth
              size="small"
              loading={isMembersLoading}
              options={memberOptions}
              value={selectedMember}
              onChange={(_event, newValue) => setSelectedMember(newValue)}
              getOptionLabel={getMemberLabel}
              isOptionEqualToValue={(option, value) => option?.Member_id === value?.Member_id}
              filterOptions={(options, { inputValue }) => {
                const q = inputValue.trim().toLowerCase();
                if (!q) return options.slice(0, 50);
                return options
                  .filter((m: any) => {
                    const name = String(m.Name || m.name || '').toLowerCase();
                    const code = String(m.member_code || m.memberCode || m.Vendor_id || m.vendor_id || '').toLowerCase();
                    const memberId = String(m.Member_id || m.member_id || '').toLowerCase();
                    return name.includes(q) || code.includes(q) || memberId.includes(q);
                  })
                  .slice(0, 50);
              }}
              renderOption={(props, option) => (
                <li {...props} key={option.Member_id || option._id}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {option.Name || option.name || 'Vendor'} ({option.member_code || option.Vendor_id || option.Member_id})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Member ID: {option.Member_id}
                    </Typography>
                  </Box>
                </li>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Vendor Name / ID"
                  placeholder="Search by Name, Vendor ID or Member ID"
                  helperText={
                    isMembersLoading
                      ? 'Loading vendors...'
                      : selectedMember
                      ? `${selectedMember.Name || selectedMember.name || 'Vendor'} (ID: ${selectedMember.Member_id})`
                      : 'Type name (e.g. Vasantha) or ID (e.g. 565398)'
                  }
                />
              )}
            />

            <FormControl fullWidth size="small">
              <InputLabel id="admin-dialog-pkg-label">Add-On Package</InputLabel>
              <Select
                labelId="admin-dialog-pkg-label"
                value={selectedPkgAmount}
                label="Add-On Package"
                onChange={(e) => setSelectedPkgAmount(e.target.value)}
              >
                {PACKAGES.map((pkg) => (
                  <MenuItem key={pkg.id} value={String(pkg.amount)}>
                    {pkg.title} — ₹{pkg.amount.toLocaleString('en-IN')}
                  </MenuItem>
                ))}
                <MenuItem value="CUSTOM" sx={{ fontWeight: 700, color: '#0a2558' }}>
                  Custom Amount (Enter ₹)
                </MenuItem>
              </Select>
            </FormControl>

            {isCustomAmount && (
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Custom Package Amount (₹)"
                placeholder="Enter amount (min ₹100)"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                inputProps={{ min: 100 }}
                error={customAmount !== '' && (!effectiveAmount || effectiveAmount < 100)}
                helperText={
                  customAmount !== '' && (!effectiveAmount || effectiveAmount < 100)
                    ? 'Minimum add-on package amount is ₹100'
                    : effectiveAmount >= 100
                    ? `Daily Incentive (0.50%): ₹${(effectiveAmount * 0.005).toLocaleString('en-IN', { maximumFractionDigits: 2 })}/day × 400 days`
                    : 'Enter any custom amount (minimum ₹100)'
                }
              />
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
        {confirmStep ? (
          <>
            <Button onClick={() => setConfirmStep(false)} disabled={isBuyingDirect}>
              Back
            </Button>
            <Button
              variant="contained"
              onClick={handleConfirmDirectBuy}
              disabled={isBuyingDirect}
              sx={{ backgroundColor: '#0a2558', fontWeight: 700, textTransform: 'none' }}
            >
              {isBuyingDirect ? 'Purchasing...' : 'Confirm & Buy'}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose} disabled={isBuyingDirect}>
              Cancel
            </Button>
            <Button
              variant="contained"
              startIcon={<AddShoppingCartIcon />}
              disabled={isBuyingDirect || isMembersLoading || !selectedMember || !effectiveAmount || isNaN(effectiveAmount) || effectiveAmount < 100}
              onClick={() => setConfirmStep(true)}
              sx={{ backgroundColor: '#0a2558', fontWeight: 700, textTransform: 'none' }}
            >
              Buy Add-On
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default AdminDirectAddOnDialog;
