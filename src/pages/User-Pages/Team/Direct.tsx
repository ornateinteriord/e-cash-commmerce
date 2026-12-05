import DataTable from 'react-data-table-component';
import { Card, CardContent, TextField, CircularProgress } from '@mui/material';
import { DASHBOARD_CUTSOM_STYLE, getDirectColumns } from '../../../utils/DataTableColumnsProvider';
import { useGetSponsers } from '../../../api/Memeber';
import { useEffect } from 'react';
import { toast } from 'react-toastify';
import useSearch from '../../../hooks/SearchQuery';

import TokenService from '../../../api/token/tokenService';

const Direct = () => {
  const memberId = TokenService.getMemberId();
  const { data: sponsers, isLoading, isError, error } = useGetSponsers(memberId);

  useEffect(() => {
    if (isError) toast.error(error.message);
  }, [isError, error]);

  const { searchQuery, setSearchQuery, filteredData } = useSearch(sponsers?.sponsoredUsers || [])


  return (
    <Card sx={{ m: { xs: 1.5, sm: 2.5, md: '2rem' }, mt: { xs: 2, sm: 4, md: 10 } }}>
      <CardContent>
        <div style={{ marginBottom: "1rem", color: "#000", fontWeight: "bold", fontSize: "1.25rem"     }}>{!isLoading && `List of Direct (${sponsers?.sponsoredUsers?.length})`}</div>
          <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <DataTable
              columns={getDirectColumns()}
              data={filteredData}
              pagination
              progressPending={isLoading}
              progressComponent={
                <CircularProgress size={"4rem"} sx={{ color: "#0a2558" }} />
              }
              paginationPerPage={25}
              paginationRowsPerPageOptions={[25, 50, 100]}
              highlightOnHover
              customStyles={DASHBOARD_CUTSOM_STYLE}
              subHeader
              subHeaderComponent={
                <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', padding: '0.5rem' }}>
                  <TextField
                    placeholder="Search"
                    variant="outlined"
                    size="small"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              }
            />
          </div>
      </CardContent>
    </Card>
  );
};

export default Direct;
