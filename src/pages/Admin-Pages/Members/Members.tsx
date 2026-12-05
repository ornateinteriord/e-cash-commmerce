import DataTable from 'react-data-table-component';
import { Card, CardContent, TextField, Typography, Button, Grid, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, Box, Divider, FormControl, InputLabel, Select, MenuItem, Chip, Alert } from '@mui/material';
import { CheckCircle, WarningAmber } from '@mui/icons-material';
import { DASHBOARD_CUTSOM_STYLE, getMembersColumns, getPendingMembersColumns, getPermissionsColumns } from '../../../utils/DataTableColumnsProvider';
import './Members.scss'
import { MuiDatePicker } from '../../../components/common/DateFilterComponent';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useGetAllMembersDetails, useUpdateMemberStatus, useImpersonate } from '../../../api/Admin';
import { useNavigate } from 'react-router-dom';
import useSearch from '../../../hooks/SearchQuery';
import { useActivatePackage } from '../../../api/Memeber';

interface MemberTableProps {
  title: string;
  summaryTitle: string;
  data: any[];
  showEdit?: boolean;
  showView?: boolean;
  showActivate?: boolean;
  isLoading?: boolean;
  onActivate?: (member: any) => void;
  isActivating?: boolean;
  showDashboard?: boolean;
}

const MemberTable = ({
  title,
  summaryTitle,
  data,
  showEdit = false,
  showView = false,
  showActivate = false,
  isLoading = false,
  onActivate,
  isActivating = false,
  showDashboard = false
}: MemberTableProps) => {
  const [isEdit, setIsEdit] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const {
    searchQuery,
    setSearchQuery,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    appliedDates,
    handleDateSearch,
    handleDateReset,
    filteredData,
  } = useSearch(data);

  const [dashboardDialogOpen, setDashboardDialogOpen] = useState(false);
  const [memberToImpersonate, setMemberToImpersonate] = useState<any>(null);
  const { mutate: impersonate, isPending: isImpersonating } = useImpersonate();

  const navigate = useNavigate()

  const handleDashboardClick = (member: any) => {
    setMemberToImpersonate(member);
    setDashboardDialogOpen(true);
  };

  const confirmImpersonation = () => {
    if (!memberToImpersonate) return;

    impersonate(memberToImpersonate.Member_id, {
      onSuccess: (response) => {
        if (response.success && response.token) {
          setDashboardDialogOpen(false);
          // Open the impersonation route in a new tab with the token
          const url = `${window.location.origin}/impersonate?token=${response.token}`;
          window.open(url, '_blank');
          setMemberToImpersonate(null);
        }
      }
    });
  };

  const handleEditClick = (memberId: string) => {
    setIsEdit(true);
    setSelectedMemberId(memberId);
  };

  const handleViewClick = (memberId: string) => {
    navigate(`/admin/members/${memberId}`);
  };

  const handleActivateClick = (member: any) => {
    if (onActivate) {
      onActivate(member);
    }
  };

  useEffect(() => {
    if (isEdit) {
      navigate(`/admin/members/${selectedMemberId}`)
    }
  }, [isEdit])

  // Determine which columns to use based on props
  const getColumns = () => {
    if (showActivate && onActivate) {
      return getPendingMembersColumns(handleActivateClick, isActivating);
    } else {
      return getMembersColumns(
        showEdit, 
        handleEditClick, 
        showView ? handleViewClick : undefined, 
        showDashboard ? handleDashboardClick : undefined
      );
    }
  };

  return (
    <>
      <Grid
        className="filter-container"
        sx={{
          margin: { xs: '0.75rem', sm: '1rem', md: '1.5rem' },
          mt: { xs: 4, sm: 10, md: 11 },
        }}
      >
        <Typography
          variant="h4"
          sx={{
            fontSize: { xs: '1.35rem', sm: '1.55rem', md: '1.75rem' },
            fontWeight: 700,
            color: '#1e293b',
            letterSpacing: '-0.02em',
          }}
        >
          {title}
        </Typography>
        <Grid className="filter-actions">
          <Box className="date-filter-group">
            <MuiDatePicker date={fromDate} setDate={setFromDate} label="From Date" />
            <MuiDatePicker date={toDate} setDate={setToDate} label="To Date" />
          </Box>
          <Box className="btn-group">
            <Button
              variant="contained"
              onClick={handleDateSearch}
              sx={{
                backgroundColor: '#0a2558',
                '&:hover': { backgroundColor: '#0a2558' },
                whiteSpace: "nowrap",
                minWidth: "80px",
              }}
            >
              Search
            </Button>
            {(fromDate || toDate || appliedDates.from || appliedDates.to) && (
              <Button
                variant="outlined"
                onClick={handleDateReset}
                sx={{
                  borderColor: '#0a2558',
                  color: '#0a2558',
                  '&:hover': { borderColor: '#0a2558', backgroundColor: 'rgba(10, 37, 88, 0.04)' },
                  whiteSpace: "nowrap",
                  minWidth: "80px",
                }}
              >
                Reset
              </Button>
            )}
          </Box>
        </Grid>
      </Grid>
      <Card
        sx={{
          margin: { xs: '0.75rem', sm: '1rem', md: '1.5rem' },
          mt: 2,
          borderRadius: 2,
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
          overflow: 'hidden',
        }}
      >
        <CardContent sx={{ p: { xs: 1.5, sm: 2, md: 2.5 } }}>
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
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                color: '#1e293b',
                fontSize: { xs: '1.1rem', sm: '1.25rem' },
              }}
            >
              {summaryTitle}
            </Typography>
            <TextField
              size="small"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{
                width: { xs: '100%', sm: 220, md: 260 },
              }}
            />
          </Box>
          <Box sx={{ width: '100%', overflowX: 'auto' }}>
            <DataTable
              columns={getColumns()}
              data={filteredData}
              pagination
              customStyles={DASHBOARD_CUTSOM_STYLE}
              paginationPerPage={25}
              progressPending={isLoading}
              progressComponent={
                <CircularProgress size={"4rem"} sx={{ color: "#0a2558" }} />
              }
              paginationRowsPerPageOptions={[25, 50, 100]}
              highlightOnHover
              responsive
            />
          </Box>
        </CardContent>
      </Card>

      {/* ── Go to Dashboard Confirmation Dialog ── */}
      <Dialog
        open={dashboardDialogOpen}
        onClose={() => !isImpersonating && setDashboardDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: { borderRadius: '16px', p: 1 }
        }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#0a2558', pb: 1 }}>
          Go to Dashboard?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ color: '#555', mb: 2 }}>
            Do you want to open the dashboard for vendor <strong>{memberToImpersonate?.Name} ({memberToImpersonate?.member_code || memberToImpersonate?.Member_id})</strong> in a new tab?
          </Typography>
          <Typography variant="caption" color="text.secondary">
            This will allow you to view the application as this vendor.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setDashboardDialogOpen(false)}
            disabled={isImpersonating}
            variant="outlined"
            sx={{ borderRadius: '8px', textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            onClick={confirmImpersonation}
            disabled={isImpersonating}
            variant="contained"
            sx={{
              backgroundColor: '#0a2558',
              '&:hover': { backgroundColor: '#081d47' },
              borderRadius: '8px',
              textTransform: 'none',
              px: 3
            }}
          >
            {isImpersonating ? <CircularProgress size={20} color="inherit" /> : 'Go to Dashboard'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

interface Member {
  Member_id: string;
  Date_of_joining: string;
  password: string;
  Sponsor_name: number | string;
  spackage: number | string;
  mobileno: number | string;
  status: string;
  Name: string;
  package_value?: number | string;
}

type status = "All" | "active" | "Inactive" | "Pending";

const useMembers = (status: status) => {
  const { data: members, isLoading, isError, error } = useGetAllMembersDetails()

  useEffect(() => {
    if (isError) {
      const err = error as any;
      toast.error(
        err?.response.data.message || "Failed to fetch Transaction details"
      );
    }
  }, [isError, error]);

  const memberdata = Array.isArray(members)
    ? members.filter((member: Member) => (status === "All" ? true : member.status?.toLowerCase() === status.toLowerCase())).map((member: Member, index) => ({
      ...member,
      sNo: index + 1,
    }))
    : [];

  return { memberdata, isLoading };
};

export const Members = () => {
  const { memberdata, isLoading } = useMembers("All");
  return (
    <MemberTable
      title="All Vendors"
      summaryTitle="List of All Vendors"
      showEdit
      showView
      data={memberdata}
      isLoading={isLoading}
    />
  );
};

export const ActiveMembers = () => {
  const { memberdata, isLoading } = useMembers("active")
  return (
    <MemberTable
      title="Active Vendors"
      summaryTitle="List of Active Vendors"
      showView
      showDashboard
      data={memberdata}
      isLoading={isLoading}
    />
  )
}

export const InActiveMembers = () => {
  const { memberdata, isLoading } = useMembers("Inactive")
  return (
    <MemberTable
      title="Inactive Vendors"
      summaryTitle="List of Inactive Vendors"
      showView
      data={memberdata}
      isLoading={isLoading}
    />
  )
}

// Preset Package Plans for Admin Activation
interface PackageOptionItem {
  value: string;
  name: string;
  amount: number;
  tag?: string;
  isNonIncome?: boolean;
}

const PRESENT_PACKAGES: PackageOptionItem[] = [
  { value: 'Ecash_25000',           name: 'Starter Store',              amount: 25000,  tag: '₹25,000' },
  { value: 'Ecash_25000_NonIncome', name: '25000 Package (Non Income)', amount: 25000,  tag: '₹25,000 (Non Income)', isNonIncome: true },
  { value: 'Ecash_50000',           name: 'Prime Merchant',              amount: 50000,  tag: '₹50,000' },
  { value: 'Ecash_100000',          name: 'Power Seller Hub',            amount: 100000, tag: '₹1,00,000' },
  { value: 'Ecash_200000',          name: 'Super Store Partner',         amount: 200000, tag: '₹2,00,000' },
  { value: 'Ecash_500000',          name: 'Mega Flagship Store',         amount: 500000, tag: '₹5,00,000' },
];

export const PendingMembers = () => {
  const { memberdata, isLoading } = useMembers("Pending");
  const { mutate: activatePackage, isPending: isActivating } = useActivatePackage();

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [selectedPackage, setSelectedPackage] = useState<string>('');


  const handleActivateClick = (member: any) => {
    setSelectedMember(member);
    const existingVal = Number(member?.package_value || member?.amount || 0);
    const isMemberNonIncome = member?.is_non_income || String(member?.spackage || '').toLowerCase().includes('non income');
    const matched = PRESENT_PACKAGES.find(p => p.amount === existingVal && (isMemberNonIncome ? p.isNonIncome : !p.isNonIncome));
    if (matched) {
      setSelectedPackage(matched.value);
    } else {
      setSelectedPackage('');
    }
    setDialogOpen(true);
  };

  const selectedPkgObj = PRESENT_PACKAGES.find(p => p.value === selectedPackage);
  const effectiveAmount = selectedPkgObj ? selectedPkgObj.amount : 0;

  const handleConfirm = () => {
    if (!selectedMember) return;

    if (!selectedPackage || effectiveAmount <= 0) {
      toast.error('Please select a valid package plan to activate the vendor.');
      return;
    }

    const packageType = selectedPackage;

    activatePackage(
      { memberId: selectedMember.Member_id, packageType },
      {
        onSuccess: () => {
          toast.dismiss();
          toast.success(`Vendor ${selectedMember.Name || selectedMember.Member_id} activated successfully with ₹${effectiveAmount.toLocaleString('en-IN')} package!`);
          setDialogOpen(false);
          setSelectedMember(null);
          setSelectedPackage('');
        },
        onError: (err: any) => {
          toast.dismiss();
          toast.error(err?.response?.data?.message || 'Failed to activate vendor');
        },
      }
    );
  };

  const primaryColor = '#0a2558';

  return (
    <>
      <MemberTable
        title="Pending Vendors"
        summaryTitle="List of Pending Vendors"
        data={memberdata}
        showActivate={true}
        isLoading={isLoading}
        onActivate={handleActivateClick}
        isActivating={isActivating}
      />

      {/* ── Activation Confirmation Dialog With Package Dropdown ── */}
      <Dialog
        open={dialogOpen}
        onClose={() => !isActivating && setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ backgroundColor: primaryColor, color: '#fff', fontWeight: 600 }}>
          Activate Pending Vendor
        </DialogTitle>

        <DialogContent sx={{ pt: 3 }}>
          {/* Vendor Details */}
          <Box sx={{ backgroundColor: '#f5f7fa', borderRadius: 2, p: 2, mb: 2.5 }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ fontWeight: 700 }}>
              Vendor Information
            </Typography>
            <Divider sx={{ mb: 1.5 }} />
            <Grid container spacing={1.5}>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Mobile No</Typography>
                <Typography variant="body2" fontWeight={700}>{selectedMember?.Member_id}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Vendor Code</Typography>
                <Typography variant="body2" fontWeight={700} sx={{ color: '#6366f1' }}>
                  {selectedMember?.member_code || '-'}
                </Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Name</Typography>
                <Typography variant="body2" fontWeight={600}>{selectedMember?.Name}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Sponsor</Typography>
                <Typography variant="body2" fontWeight={600}>{selectedMember?.Sponsor_name ?? '-'}</Typography>
              </Grid>
              <Grid item xs={6}>
                <Typography variant="caption" color="text.secondary">Current Status</Typography>
                <Typography variant="body2" fontWeight={700} sx={{ color: '#f59e0b' }}>
                  {selectedMember?.status}
                </Typography>
              </Grid>
            </Grid>
          </Box>

          {/* Package Selection Dropdown (Mandatory) */}
          <Box sx={{ mt: 1 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#1e293b' }}>
              Select Package Plan <span style={{ color: '#ef4444' }}>*</span>
            </Typography>

            <FormControl fullWidth size="medium">
              <InputLabel id="pending-package-select-label">Choose Package</InputLabel>
              <Select
                labelId="pending-package-select-label"
                value={selectedPackage}
                label="Choose Package"
                onChange={(e) => setSelectedPackage(e.target.value)}
                sx={{
                  borderRadius: '10px',
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: primaryColor },
                }}
              >
                <MenuItem value="" disabled>
                  <em>-- Select a Package Plan --</em>
                </MenuItem>
                {PRESENT_PACKAGES.map((pkg) => (
                  <MenuItem key={pkg.value} value={pkg.value} sx={{ py: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography sx={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {pkg.name}
                        </Typography>
                        {pkg.isNonIncome && (
                          <Chip
                            label="Non-Income"
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              backgroundColor: '#ffedd5',
                              color: '#c2410c'
                            }}
                          />
                        )}
                      </Box>
                      <Chip
                        label={pkg.tag || `₹${pkg.amount.toLocaleString('en-IN')}`}
                        size="small"
                        sx={{
                          ml: 1.5,
                          height: 22,
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          backgroundColor: pkg.isNonIncome ? '#fed7aa' : '#e0e7ff',
                          color: pkg.isNonIncome ? '#9a3412' : '#3730a3'
                        }}
                      />
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Live Benefits Breakdown Preview */}
            {effectiveAmount > 0 ? (
              selectedPkgObj?.isNonIncome ? (
                <Box sx={{ mt: 2.5, p: 2, borderRadius: 2, bgcolor: '#fff7ed', border: '1px solid #fed7aa' }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#c2410c', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Non-Income Package (Display Only)
                  </Typography>
                  <Divider sx={{ my: 1, borderColor: '#fed7aa' }} />
                  <Grid container spacing={1.5}>
                    <Grid item xs={4}>
                      <Typography variant="caption" color="text.secondary">Package Value</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#ea580c' }}>
                        ₹{effectiveAmount.toLocaleString('en-IN')}
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="caption" color="text.secondary">Daily ROI</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#64748b' }}>
                        No ROI (₹0)
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="caption" color="text.secondary">Level Income</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#64748b' }}>
                        No Income (₹0)
                      </Typography>
                    </Grid>
                  </Grid>
                  <Typography variant="caption" sx={{ display: 'block', mt: 1, color: '#9a3412', fontWeight: 600 }}>
                    ℹ️ Package shows on user profile. No daily ROI or MLM level commissions will be distributed.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ mt: 2.5, p: 2, borderRadius: 2, bgcolor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Package Benefits Preview
                  </Typography>
                  <Divider sx={{ my: 1, borderColor: '#bbf7d0' }} />
                  <Grid container spacing={1.5}>
                    <Grid item xs={4}>
                      <Typography variant="caption" color="text.secondary">Package Value</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#15803d' }}>
                        ₹{effectiveAmount.toLocaleString('en-IN')}
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="caption" color="text.secondary">Daily ROI (400 Days)</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#0369a1' }}>
                        ₹{(effectiveAmount * 0.005).toFixed(2)}/day
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="caption" color="text.secondary">Direct Sponsor (5%)</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#7c3aed' }}>
                        ₹{(effectiveAmount * 0.05).toLocaleString('en-IN')}
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>
              )
            ) : (
              <Alert severity="warning" sx={{ mt: 2, borderRadius: 2 }}>
                Vendor activation requires selecting a package. Activation without a package is disabled.
              </Alert>
            )}
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button
            onClick={() => setDialogOpen(false)}
            disabled={isActivating}
            variant="outlined"
            sx={{ borderColor: '#ccc', color: '#555', textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isActivating || !selectedPackage || effectiveAmount <= 0}
            variant="contained"
            startIcon={isActivating ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : <CheckCircle />}
            sx={{
              backgroundColor: primaryColor,
              textTransform: 'none',
              fontWeight: 700,
              px: 2.5,
              '&:hover': { backgroundColor: '#081d47' },
              '&:disabled': { backgroundColor: '#ccc' },
            }}
          >
            {isActivating ? 'Activating...' : 'Confirm Activation'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export const PermissionsMembers = () => {
  const { data: members, isLoading } = useGetAllMembersDetails();
  const { mutate: updateStatus, isPending: isUpdating } = useUpdateMemberStatus();

  // Confirmation dialog state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<{ id: string, name: string, currentStatus: string } | null>(null);

  const handleToggleClick = (memberId: string, currentStatus: string, name: string) => {
    setSelectedMember({ id: memberId, name: name, currentStatus });
    setConfirmOpen(true);
  };

  const handleConfirmToggle = () => {
    if (!selectedMember) return;

    const isActive = selectedMember.currentStatus.toLowerCase() === 'active';
    const newStatus = isActive ? 'Inactive' : 'Active';

    // Use upgrade_status for this specific ROI permissions page
    updateStatus({ memberId: selectedMember.id, upgrade_status: newStatus }, {
      onSuccess: () => {
        toast.success(`Vendor ${newStatus === 'Active' ? 'activated' : 'inactive'} success`);
        setConfirmOpen(false);
        setSelectedMember(null);
      },
      onError: () => {
        setConfirmOpen(false);
      }
    });
  };

  // Update handleToggleStatus wrapper for the column definition
  const onToggleRequest = (memberId: string, currentStatus: string) => {
    const member = filteredData.find(m => m.Member_id === memberId);
    handleToggleClick(memberId, currentStatus, member?.Name || 'Vendor');
  };

  // Filter members who are "ROI Active" (have a package)
  const filteredData = Array.isArray(members)
    ? members.filter((member: any) => member.upgrade_status === 'Active' || member.upgrade_status === 'Inactive' || member.package_value > 0)
      .map((member: any, index: number) => ({
        ...member,
        sNo: index + 1,
      }))
    : [];

  return (
    <>
      <Grid className="filter-container" sx={{ m: { xs: 1.5, sm: 2.5, md: '2rem' }, mt: 2 }}>
        <Typography variant="h4">Vendor Permissions</Typography>
      </Grid>
      <Card sx={{ m: { xs: 1.5, sm: 2.5, md: '2rem' }, mt: 2 }}>
        <CardContent>
          <div style={{ marginBottom: "1rem", color: "#000", fontWeight: "bold", fontSize: "1.25rem"     }}>List of ROI Active Vendors</div>
          <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <DataTable
                columns={getPermissionsColumns(onToggleRequest, isUpdating)}
                data={filteredData}
                pagination
                customStyles={DASHBOARD_CUTSOM_STYLE}
                paginationPerPage={25}
                progressPending={isLoading}
                progressComponent={
                  <CircularProgress size={"4rem"} sx={{ color: "#0a2558" }} />
                }
                paginationRowsPerPageOptions={[25, 50, 100]}
                highlightOnHover
              />
          </div>
        </CardContent>
      </Card>

      {/* ── Status Toggle Confirmation Dialog (Modern) ── */}
      <Dialog
        open={confirmOpen}
        onClose={() => !isUpdating && setConfirmOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: '20px',
            padding: '16px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
            overflow: 'visible'
          }
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', py: 2 }}>
          {/* Top Icon Circle */}
          <Box sx={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 3,
            backgroundColor: selectedMember?.currentStatus.toLowerCase() === 'active' ? '#fff0f0' : '#f0fff4',
            color: selectedMember?.currentStatus.toLowerCase() === 'active' ? '#ff4d4d' : '#2ecc71',
            boxShadow: '0 10px 20px rgba(0,0,0,0.05)'
          }}>
            {selectedMember?.currentStatus.toLowerCase() === 'active' ?
              <WarningAmber sx={{ fontSize: '40px' }} /> :
              <CheckCircle sx={{ fontSize: '40px' }} />
            }
          </Box>

          <Typography variant="h5" sx={{ fontWeight: 700, color: '#1a237e', mb: 1.5 }}>
            {selectedMember?.currentStatus.toLowerCase() === 'active' ? 'Inactive Vendor?' : 'Active Vendor?'}
          </Typography>

          <Typography variant="body1" sx={{ color: '#5f6368', px: 2, mb: 4, lineHeight: 1.6 }}>
            Are you sure you want to {selectedMember?.currentStatus.toLowerCase() === 'active' ? 'Inactive' : 'Active'}{' '}
            this vendor <strong>{selectedMember?.name}</strong>?
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, width: '100%', px: 2 }}>
            <Button
              fullWidth
              onClick={() => setConfirmOpen(false)}
              disabled={isUpdating}
              variant="outlined"
              sx={{
                borderRadius: '12px',
                py: 1.5,
                textTransform: 'none',
                fontWeight: 600,
                borderColor: '#e0e0e0',
                color: '#5f6368',
                '&:hover': { backgroundColor: '#f8f9fa', borderColor: '#d0d0d0' }
              }}
            >
              No, Keep it
            </Button>
            <Button
              fullWidth
              onClick={handleConfirmToggle}
              disabled={isUpdating}
              variant="contained"
              sx={{
                borderRadius: '12px',
                py: 1.5,
                textTransform: 'none',
                fontWeight: 600,
                boxShadow: 'none',
                backgroundColor: selectedMember?.currentStatus === 'active' ? '#ff4d4d' : '#2ecc71',
                '&:hover': {
                  backgroundColor: selectedMember?.currentStatus === 'active' ? '#e60000' : '#27ae60',
                  boxShadow: '0 8px 16px rgba(0,0,0,0.1)'
                }
              }}
            >
              {isUpdating ? <CircularProgress size={24} color="inherit" /> : `Yes, ${selectedMember?.currentStatus === 'active' ? 'Disable' : 'Enable'}`}
            </Button>
          </Box>
        </Box>
      </Dialog>
    </>
  );
};

export default Members;

