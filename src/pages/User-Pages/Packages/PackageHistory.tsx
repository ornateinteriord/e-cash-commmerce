import { Card, CardContent, TextField } from '@mui/material';
import DataTable from 'react-data-table-component';
import { useMediaQuery } from '@mui/material';
import { DASHBOARD_CUTSOM_STYLE, getUserPackageHistoryColumns } from '../../../utils/DataTableColumnsProvider';
import { useGetPackagehistory } from '../../../api/Memeber';
import { CircularProgress } from '@mui/material';
import { useEffect } from 'react';
import { toast } from 'react-toastify';
import useSearch from '../../../hooks/SearchQuery';

const PackageHistory = () => {
  const isMobile = useMediaQuery('(max-width:600px)');
  const { data: historyData, isLoading, isError, error } = useGetPackagehistory();
  const { filteredData, searchQuery, setSearchQuery } = useSearch(historyData);

  useEffect(() => {
    const err = error as any;
    if (isError) {
      toast.error(err?.response?.data?.message || 'Something went wrong');
    }
  }, [isError, error]);

  return (
    <Card sx={{
      m: isMobile ? '0.75rem' : '2rem',
      mt: { xs: 2, sm: 4, md: 10 }
    }}>
      <CardContent sx={{ padding: isMobile ? '12px' : '24px' }}>
        <div style={{ marginBottom: "1rem", color: "#000", fontWeight: "bold", fontSize: "1.25rem"     }}>Package History</div>
          <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <DataTable
              columns={getUserPackageHistoryColumns()}
              data={filteredData}
              pagination
              customStyles={DASHBOARD_CUTSOM_STYLE}
              paginationPerPage={isMobile ? 10 : 25}
              paginationRowsPerPageOptions={isMobile ? [10, 20, 50] : [25, 50, 100]}
              highlightOnHover
              progressPending={isLoading}
              progressComponent={<CircularProgress />}
              noDataComponent={<div>No data found</div>}
              responsive
              subHeader
              subHeaderComponent={
                <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', padding: isMobile ? '0.25rem' : '0.5rem' }}>
                  <TextField
                    placeholder="Search"
                    variant="outlined"
                    size="small"
                    onChange={(e) => setSearchQuery(e.target.value)}
                    value={searchQuery}
                    sx={{ width: isMobile ? '100%' : 'auto' }}
                  />
                </div>
              }
            />
          </div>
      </CardContent>
    </Card>
  );
};

export default PackageHistory;
