/*
 * code from reactflow website
 */
import React from 'react';
import { Handle } from '@xyflow/react';
import { shallow } from 'zustand/shallow';
import { useStore } from '../store';
import { Box, Typography } from '@mui/material';

export default function InputNode({ id, data }) {

  return (

    <Box sx={{ boxShadow: 5, padding: 0, width: 200, margin: '0 auto', border: '1px solid #ccc', borderRadius: 2 }}>
    <Handle type="source" position="right" />
    <div style={{ background: '#A7C7E7', padding: 10 }}>
			<Typography variant="h4">
					Input Task
			</Typography>
    </div>
		</Box>
  );
}
