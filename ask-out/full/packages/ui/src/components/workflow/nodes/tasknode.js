'use client';
import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { Box, Typography, TextField, Select, MenuItem, FormControl, InputLabel, Switch, FormControlLabel } from '@mui/material';
import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { shallow } from 'zustand/shallow';
import { useStore } from '../store';

const selector = (id) => (store) => ({
	setPrompt: (e) => store.updateNode(id, { prompt: e.target.value }),
	setProcessor: (e) => store.updateNode(id, { processor: e.target.value }),
	setModel: (e) => store.updateNode(id, { model: e.target.value }),
	setIsParallel: (e) => store.updateNode(id, { isParallel: e.target.value }),
});

export default function TaskNode({ id, data }) {
  const { setIsParallel, setPrompt, setProcessor, setModel} = useStore(selector(id), shallow);

  const handlePromptChange = (event) => {
    setPrompt(event);
  };

  return (
    <Box sx={{ bgcolor: '#fff', boxShadow: 5, padding: 0, maxWidth: 400, margin: '0 auto', border: '1px solid #ccc', borderRadius: 2 }}>
      <Handle type="source" position="right" />
      <Handle type="target" position="left" />
      <Typography variant="h6" sx={{ backgroundColor: '#f0f4c3', padding: 1, margin: 0, borderRadius: 1, textAlign: 'center' }}>
        Task Node
      </Typography>
			<Box sx={{ padding: 1 }}>
      <FormControl fullWidth margin="normal">
        <TextField 
          label="System Prompt" 
          variant="outlined" 
					value={data.prompt}
					onChange={handlePromptChange}
          multiline 
          rows={4} 
          sx={{ backgroundColor: '#e3f2fd' }} 
        />
      </FormControl>
 			<Accordion elevation={0}>
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            aria-controls="panel1a-content"
            id="panel1a-header"
          >
            <Typography>Advanced Settings</Typography>
          </AccordionSummary>
     	<AccordionDetails>
      <FormControl fullWidth margin="normal">
        <InputLabel id="processor-label">Processor</InputLabel>
        <Select
          labelId="processor-label"
          className="nodrag"
          value={data.processor}
          onChange={setProcessor}
          label="Processor"
        >
          <MenuItem value="processor1">Processor 1</MenuItem>
          <MenuItem value="processor2">Processor 2</MenuItem>
          <MenuItem value="processor3">Processor 3</MenuItem>
        </Select>
      </FormControl>
      <FormControl fullWidth margin="normal">
        <InputLabel id="model-label">Model</InputLabel>
        <Select
          labelId="model-label"
          className="nodrag"
          value={data.model}
          onChange={setModel}
          label="Model"
        >
          <MenuItem value="model1">Model 1</MenuItem>
          <MenuItem value="model2">Model 2</MenuItem>
          <MenuItem value="model3">Model 3</MenuItem>
        </Select>
      </FormControl>
      <FormControlLabel
        control={<Switch checked={data.isParallel} onChange={setIsParallel} />}
        label={"Run subtasks in parallel"}
      />
			</AccordionDetails>
     	</Accordion>
			</Box>
    </Box>
  );
};
