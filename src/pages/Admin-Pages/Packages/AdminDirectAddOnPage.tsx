import { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Autocomplete,
} from '@mui/material';
import AddShoppingCartIcon from '@mui/icons-material/AddShoppingCart';
import { toast } from 'react-toastify';
import { useGetAllMembersDetails } from '../../../api/Admin';
import { useBuyPackageDirectlyMutation } from '../../../api/Packages';
import { PACKAGES } from '../../User-Pages/UserDashboard/UserPackagesPage';

const AdminDirectAddOnPage = () => {
  const { data: members = [], isLoading: isMembersLoading } = useGetAllMembersDetails();
  const { mutate: buyPackageDirectly, isPending: isBuyingDirect } = useBuyPackageDirectlyMutation();

  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [selectedPkgAmount, setSelectedPkgAmount] = useState<string>('500000');
  const [confirmDirectOpen, setConfirmDirectOpen] = useState(false);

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
    const amountNum = Number(selectedPkgAmount);
    if (!amountNum) {
      toast.error('Please select a package');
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
            setConfirmDirectOpen(false);
            setSelectedMember(null);
          }
        },
      }
    );
  };

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 }, mt: { xs: 2, sm: 4, md: 11 } }}>
      <Typography
        variant="h4"
        sx={{
          mb: { xs: 2, md: 3 },
          fontWeight: 700,
          color: '#1e293b',
          fontSize: { xs: '1.35rem', sm: '1.55rem', md: '1.75rem' },
          letterSpacing: '-0.02em',
        }}
      >
        Add-On Package
      </Typography>

      <Card sx={{ width: '100%', border: '1px solid #e2e8f0', boxShadow: '0 4px 14px rgba(10, 37, 88, 0.06)' }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
            <AddShoppingCartIcon sx={{ color: '#0a2558' }} />
            <Typography variant="h6" sx={{ color: '#0a2558', fontWeight: 700, fontSize: { xs: '1rem', sm: '1.15rem' } }}>
              Direct Buy Add-On Package for Vendor (Admin)
            </Typography>
          </Box>

          <Grid container spacing={2.5} alignItems="flex-start">
            <Grid item xs={12} md={4}>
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
            </Grid>
            <Grid item xs={12} md={5}>
              <FormControl fullWidth size="small">
                <InputLabel id="admin-direct-pkg-label">Add-On Package</InputLabel>
                <Select
                  labelId="admin-direct-pkg-label"
                  value={selectedPkgAmount}
                  label="Add-On Package"
                  onChange={(e) => setSelectedPkgAmount(e.target.value)}
                >
                  {PACKAGES.map((pkg) => (
                    <MenuItem key={pkg.id} value={String(pkg.amount)}>
                      {pkg.title} — ₹{pkg.amount.toLocaleString('en-IN')}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <Button
                fullWidth
                variant="contained"
                startIcon={<AddShoppingCartIcon />}
                disabled={isBuyingDirect || isMembersLoading || !selectedMember}
                onClick={() => setConfirmDirectOpen(true)}
                sx={{
                  py: 1,
                  backgroundColor: '#0a2558',
                  fontWeight: 700,
                  textTransform: 'none',
                  '&:hover': { backgroundColor: '#1e3a8a' },
                }}
              >
                {isBuyingDirect ? 'Processing...' : 'Buy Add-On'}
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Dialog
        open={confirmDirectOpen}
        onClose={() => !isBuyingDirect && setConfirmDirectOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#0a2558' }}>
          Confirm Add-On Purchase
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ color: '#334155' }}>
            Buy <strong>₹{Number(selectedPkgAmount || 0).toLocaleString('en-IN')}</strong> add-on package for{' '}
            <strong>{selectedMember?.Name || selectedMember?.name || 'Vendor'}</strong> (Vendor ID:{' '}
            <strong>{selectedMember?.member_code || selectedMember?.Vendor_id || selectedMember?.Member_id}</strong>, Member ID:{' '}
            <strong>{selectedMember?.Member_id}</strong>)?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmDirectOpen(false)} disabled={isBuyingDirect}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmDirectBuy}
            disabled={isBuyingDirect}
            sx={{ backgroundColor: '#0a2558' }}
          >
            {isBuyingDirect ? 'Purchasing...' : 'Confirm & Buy'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminDirectAddOnPage;
