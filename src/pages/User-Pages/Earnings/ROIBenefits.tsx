import DataTable from 'react-data-table-component';
import { Card, CardContent, TextField } from '@mui/material';
import { DASHBOARD_CUTSOM_STYLE, getLevelBenifitsColumns } from '../../../utils/DataTableColumnsProvider';
import { useEffect } from 'react';
import { useGetROIBenefits, useTriggerUserROI } from '../../../api/Memeber';
import TokenService from '../../../api/token/tokenService';

const ROIBenefits = () => {
  const memberId = TokenService.getMemberId();
  const triggerROI = useTriggerUserROI();

  // Forcefully trigger ROI on component mount
  useEffect(() => {
    if (memberId) {
      triggerROI.mutate(memberId);
    }
  }, [memberId]);

  const {
    data: roiBenefitsData,
    isLoading,
    isError,
    error,
  } = useGetROIBenefits(memberId);

  const benefits = Array.isArray(roiBenefitsData) ? roiBenefitsData : [];

  const processedData = benefits.map((transaction: any) => {
    // Helper for ordinal numbers (1st, 2nd, etc.)
    const getOrdinal = (n: number) => {
      const s = ["th", "st", "nd", "rd"];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };

    let levelStr = transaction.description && transaction.description.toLowerCase().includes('level')
        ? transaction.description
        : transaction.level
          ? `${getOrdinal(transaction.level)} Level Bonus`
          : 'N/A';
          
    if (levelStr) {
      levelStr = levelStr.replace(/Benefit/gi, 'Bonus');
    }

    const actualCode = transaction.related_member_code || transaction.related_member_id || transaction.member_code || 'N/A';

    return {
      id: transaction._id || transaction.transaction_id,
      date: transaction.transaction_date,
      payoutLevel: levelStr,
      memberName: transaction.related_member_name || transaction.Name || 'N/A',
      memberId: actualCode,
      memberCode: actualCode,
      amount: transaction.ew_credit || '0',
      description: transaction.description,
      transactionType: transaction.transaction_type
    };
  });

  const noDataComponent = (
    <div style={{ padding: '24px' }}>
      No ROI benefits data available
    </div>
  );

  if (isError) {
    return (
      <Card sx={{ margin: '2rem', mt: 10 }}>
        <CardContent>
          <div style={{ padding: '24px', textAlign: 'center', color: 'red' }}>
            Error loading ROI benefits data: {error?.message}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ m: { xs: 1.5, sm: 2.5, md: '2rem' }, mt: { xs: 2, sm: 4, md: 10 } }}>
      <CardContent>
        <div style={{ marginBottom: "1rem", color: "#000", fontWeight: "bold", fontSize: "1.25rem"     }}>List of ROI Benefits ({processedData.length})</div>
          <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <DataTable
              columns={getLevelBenifitsColumns()}
              data={processedData}
              pagination
              customStyles={DASHBOARD_CUTSOM_STYLE}
              paginationPerPage={25}
              paginationRowsPerPageOptions={[25, 50, 100]}
              noDataComponent={noDataComponent}
              highlightOnHover
              progressPending={isLoading}
              subHeader
              subHeaderComponent={
                <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', padding: '0.5rem' }}>
                  <TextField
                    placeholder="Search"
                    variant="outlined"
                    size="small"
                  />
                </div>
              }
            />
          </div>
      </CardContent>
    </Card>
  );
};

export default ROIBenefits;
