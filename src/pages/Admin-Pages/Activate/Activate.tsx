import React, { useState } from 'react';
import { TextField, Button, Card, CardContent, InputAdornment, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import InventoryIcon from '@mui/icons-material/Inventory';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';

const Activate: React.FC = () => {
  const [formData, setFormData] = useState({
    memberCode: '',
    package: '',
    selectedPackage: '',
    packageNo: '',
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSelectChange = (e: any) => {
    setFormData((prevData) => ({
      ...prevData,
      selectedPackage: e.target.value,
    }));
  };

  const handleSubmit = () => {
    console.log('Form Data Submitted:', formData);
    alert('Package Activated Successfully!');
  };

  return (
    <Card sx={{ m: { xs: 1.5, sm: 2.5, md: '2rem' }, mt: { xs: 2, sm: 4, md: 10 }, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}>
      <CardContent>
        <div>
          <div style={{ marginBottom: "1rem", color: "#000", fontWeight: "bold", fontSize: "1.25rem", display: "flex", alignItems: "center", gap: "8px"     }}>
            Activate Details
          </div>
          <div style={{ padding: "0 0.25rem 1rem 0.25rem" }}>
            <form style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <TextField
                label="Member Code"
                name="memberCode"
                value={formData.memberCode}
                onChange={handleInputChange}
                fullWidth
                variant="outlined"
                placeholder="Enter member code"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <PersonIcon sx={{ color: '#04112f' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '&:hover fieldset': {
                      borderColor: '#04112f',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#04112f',
                    }
                  }
                }}
              />
              <TextField
                label="Package"
                name="package"
                value={formData.package}
                onChange={handleInputChange}
                fullWidth
                variant="outlined"
                placeholder="Enter package"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <InventoryIcon sx={{ color: '#04112f' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '&:hover fieldset': {
                      borderColor: '#04112f',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#04112f',
                    }
                  }
                }}
              />
              <FormControl fullWidth>
                <InputLabel id="package-select-label">Select Package</InputLabel>
                <Select
                  labelId="package-select-label"
                  id="package-select"
                  value={formData.selectedPackage}
                  label="Select Package"
                  onChange={handleSelectChange}
                  sx={{
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#04112f',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#04112f',
                    }
                  }}
                >
                  <MenuItem value="package1">Package 1</MenuItem>
                  <MenuItem value="package2">Package 2</MenuItem>
                  <MenuItem value="package3">Package 3</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Package No"
                name="packageNo"
                value={formData.packageNo}
                onChange={handleInputChange}
                fullWidth
                variant="outlined"
                placeholder="Enter package number"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <ConfirmationNumberIcon sx={{ color: '#04112f' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '&:hover fieldset': {
                      borderColor: '#04112f',
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: '#04112f',
                    }
                  }
                }}
              />
              <Button
                variant="contained"
                onClick={handleSubmit}
                sx={{
                  backgroundColor: '#04112f',
                  alignSelf: 'flex-end',
                  '&:hover': {
                    backgroundColor: '#0a1f4d'
                  }
                }}
              >
                Submit
              </Button>
            </form>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default Activate;
