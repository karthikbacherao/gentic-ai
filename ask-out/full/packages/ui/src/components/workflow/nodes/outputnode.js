'use client';
import { Handle, Position } from '@xyflow/react';
import { shallow } from 'zustand/shallow';
import { useStore } from '../store';
import React from 'react';
import { Box, Typography, TextField, Select, MenuItem, FormControl, InputLabel, Switch, FormControlLabel } from '@mui/material';
import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

const selector = (id) => (store) => ({
	setResultsType: (e) => store.updateNode(id, { resultsType: e.target.value }),
	setEmailID: (e) => store.updateNode(id, { emailID: e.target.value }),
});

export default function OutputNode({ id, data}) {
  const { setResultsType, setEmailID } = useStore(selector(id), shallow);

  return (
    <Box sx={{ bgcolor: '#fff', boxShadow: 5, padding: 0, maxWidth: 400, margin: '0 auto', border: '1px solid #ccc', borderRadius: 2 }}>
      <Handle type="target" position="left" />
      <Typography variant="h6" sx={{ backgroundColor: '#A7C7E7', padding: 1, margin: 0, borderRadius: 1, textAlign: 'center' }}>
       Task Output Node
      </Typography>
			<Box sx={{ padding: 1 }}>
			<Typography variant="h6">
			How would you like to receive the results?
			</Typography>
      <FormControl fullWidth margin="normal">
        <InputLabel id="processor-label">Processor</InputLabel>
        <Select
          labelId="results-type"
          className="nodrag"
          value={data.resultsType}
          onChange={setResultsType}
          label="Results Type"
        >
          <MenuItem value="email">email</MenuItem>
        </Select>
      </FormControl>
      <FormControl fullWidth margin="normal">
        <TextField 
          label="email id" 
          className="nodrag"
					value={data.emailID}
					onChange={setEmailID}
          variant="outlined" 
          sx={{ backgroundColor: '#e3f2fd' }} 
        />
      </FormControl>
 
     </Box>
    </Box>
  );
};
