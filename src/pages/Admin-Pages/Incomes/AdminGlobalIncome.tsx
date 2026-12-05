import { useState } from 'react';
import { Box, Card, CardContent, TextField, Typography, CircularProgress } from '@mui/material';

import DataTable from "react-data-table-component";
import { DASHBOARD_CUTSOM_STYLE, getAdminAggregatedIncomeColumns } from '../../../utils/DataTableColumnsProvider';
import { useGetAllTransactionDetails } from '../../../api/Admin';

const AdminGlobalIncome = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: transactions, isLoading, isError } = useGetAllTransactionDetails();

  // Aggregate global income transactions by user
  const aggregatedData = (transactions || []).reduce((acc: any, curr: any) => {
    // Only process Global Income
    if (curr.transaction_type !== "Global Income") return acc;

    const memberId = curr.member_id || curr.related_member_id || 'N/A';
    if (!acc[memberId]) {
      acc[memberId] = {
        member_id: memberId,
        name: curr.Name || curr.name || curr.memberName || curr.member_name || curr.related_member_name || '-',
        totalAmount: 0,
      };
    }
    // Net amount combines EW and UW credits from the new system
    acc[memberId].totalAmount += parseFloat(curr.net_amount || curr.ew_credit || curr.amount || 0);
    return acc;
  }, {}) || {};

  const finalData = Object.values(aggregatedData);

  const filteredData = finalData.filter((benefit: any) =>
    Object.values(benefit).some(
      value =>
        value &&
        value.toString().toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const noDataComponent = (
    <div style={{ padding: "24px" }}>
      {isError ? "Error loading data" : "No data available in table"}
    </div>
  );

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', m: { xs: 1.5, sm: 2 }, mt: { xs: 2, sm: 4, md: 10 } }}>
        <Typography variant="h4" sx={{ fontSize: { xs: '1.35rem', sm: '1.75rem', md: '2.125rem' }, fontWeight: 700 }}>
          Franchise Bonus
        </Typography>
      </Box>

      <Card sx={{ m: { xs: 1.5, sm: 2 }, mt: 2 }}>
        <CardContent>
          <div style={{ marginBottom: "1rem", color: "#000", fontWeight: "bold", fontSize: "1.25rem"     }}>12% Global Non Working Details</div>
          <Box
                sx={{
                  display: "flex",
                  gap: "1rem",
                  justifyContent: "flex-end",
                  marginBottom: "1rem",
                }}
              >
                <TextField
                  size="small"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  sx={{ width: { xs: '100%', sm: 220 } }}
                />
              </Box>
              <Box sx={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <DataTable
                  columns={getAdminAggregatedIncomeColumns()}
                  data={filteredData}
                  pagination
                  customStyles={DASHBOARD_CUTSOM_STYLE}
                  paginationPerPage={25}
                  paginationRowsPerPageOptions={[25, 50, 100]}
                  highlightOnHover
                  noDataComponent={noDataComponent}
                />
              </Box>
        </CardContent>
      </Card>
    </>
  );
};

export default AdminGlobalIncome;
