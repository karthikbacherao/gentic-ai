'use client';
import { useEffect, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Close';
import {
  GridToolbarColumnsButton,
  GridToolbarFilterButton,
  GridToolbarExport,
  GridToolbarDensitySelector,
  GridRowModes,
  DataGrid,
  GridToolbarContainer,
	GridToolbarQuickFilter,
  GridActionsCellItem,
  GridRowEditStopReasons,
} from '@mui/x-data-grid';
import { Typography, Button, Select, Collapse, MenuItem, Chip, Box } from '@mui/material';

/** Local id helper — avoids @mui/x-data-grid-generator (pulls commercial Pro/Premium). */
function randomId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function CustomToolbar(props) {

  const { setRows, setRowModesModel, showCustomButton } = props;

  const handleClick = () => {
    const id = randomId();
    setRows((oldRows) => [...oldRows, { id, name: '', age: '', isNew: true }]);
    setRowModesModel((oldModel) => ({
      ...oldModel,
      [id]: { mode: GridRowModes.Edit, fieldToFocus: 'name' },
    }));
  };

  return (
    <GridToolbarContainer sx={{p:1, background: '#eee' }}>
			{ showCustomButton && 
      	<Button size="small" 
							variant="contained" color="primary" startIcon={<AddIcon />} 
							sx={{ borderRadius: '15px' }}
							onClick={handleClick}>
      	 Create Task 
      	</Button>
			}
      <GridToolbarColumnsButton />
      <GridToolbarFilterButton />
      <GridToolbarDensitySelector
        slotProps={{ tooltip: { title: 'Change density' } }}
      />
      <Box sx={{ flexGrow: 1 }} />
			<GridToolbarQuickFilter sx={{p: 0, mr: 3 }} />
      <GridToolbarExport
        slotProps={{
          tooltip: { title: 'Export data' },
          button: { variant: 'outlined' },
        }}
      />
    </GridToolbarContainer>
  );
}


function EditToolbar(props) {
  const { setRows, setRowModesModel } = props;

  const handleClick = () => {
    const id = randomId();
    setRows((oldRows) => [...oldRows, { id, name: '', age: '', isNew: true }]);
    setRowModesModel((oldModel) => ({
      ...oldModel,
      [id]: { mode: GridRowModes.Edit, fieldToFocus: 'name' },
    }));
  };

  return (
    <GridToolbarContainer>
      <Button color="primary" startIcon={<AddIcon />} onClick={handleClick}>
        Add record
      </Button>
    </GridToolbarContainer>
  );
}

export default function FullFeaturedCrudGrid({ rowsData, columnsData, showCustomButton=true }) {
  const [rows, setRows] = useState(rowsData);
  const [rowModesModel, setRowModesModel] = useState({});
	const [loading, setLoading] = useState(true);
	const [expandedRows, setExpandedRows] = useState({});
	const [activeWorkflow, setActiveWorkflow] = useState({});

	const workflows = [
		{ id: 'pm-assess-risk', label: 'Assess Risk', },
		{ id: 'pm-project-scoping', label: 'Project Scoping', },
		{ id: 'pm-resource-planning', label: 'Resource Planning' }
	];

	const ActionCell = ({ row }) => {
  	const [selectedWorkflow, setSelectedWorkflow] = useState(workflows[2].id);

  	return (
  	  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
  	    <Select
  	      value={selectedWorkflow}
  	      onChange={(event) => setSelectedWorkflow(event.target.value)}
  	      size="small"
  	      sx={{ minWidth: 170 }}
  	    >
  	      {workflows.map((workflow) => (
  	        <MenuItem key={workflow.id} value={workflow.id}>
  	          {workflow.label}
  	        </MenuItem>
  	      ))}
  	    </Select>
  	    <Button
  	      variant="outlined"
  	      color="primary"
					sx={{ p: 0, m: 0 }}
  	      onClick={() => handleRunWorkflow(row, selectedWorkflow)}
  	    >
  	      Run
  	    </Button>
  	  </Box>
  	);
	};

  const handleRunWorkflow = (row, selectedWorkflow) => {

		const workflow = workflows.filter((item) => item.id === selectedWorkflow);
    console.log('Running', selectedWorkflow, 'for row ID:', row);

		setActiveWorkflow({
			row,
			selectedWorkflow,
			status: `Running workflow ${workflow[0].label} for feature request: ${row.featureName}`
		});


    // Simulate a status update after running the workflow
    setExpandedRows((prev) => ({
      ...prev,
      [row.id]: { open: true, status: `Status of ${selectedWorkflow} for row ID ${row.id}: Completed` },
    }));

		const workflowQuery = encodeURIComponent(`Feature: ${row.featureName} Description: ${row.description}`);
		const url = `https://agents.karthikbacherao.com/workflows/${selectedWorkflow}?query=${workflowQuery}`;
		window.open(url, '_blank');
  };

  const handleRowEditStop = (params, event) => {
    if (params.reason === GridRowEditStopReasons.rowFocusOut) {
      event.defaultMuiPrevented = true;
    }
  };

	useEffect(() => {
		setLoading(false);
	}, []);

  const handleEditClick = (id) => () => {
    setRowModesModel({ ...rowModesModel, [id]: { mode: GridRowModes.Edit } });
  };

  const handleSaveClick = (id) => () => {
    setRowModesModel({ ...rowModesModel, [id]: { mode: GridRowModes.View } });
  };

  const handleDeleteClick = (id) => () => {
    setRows(rows.filter((row) => row.id !== id));
  };

  const handleCancelClick = (id) => () => {
    setRowModesModel({
      ...rowModesModel,
      [id]: { mode: GridRowModes.View, ignoreModifications: true },
    });

    const editedRow = rows.find((row) => row.id === id);
    if (editedRow.isNew) {
      setRows(rows.filter((row) => row.id !== id));
    }
  };

  const processRowUpdate = (newRow) => {
    const updatedRow = { ...newRow, isNew: false };
    setRows(rows.map((row) => (row.id === newRow.id ? updatedRow : row)));
    return updatedRow;
  };

  const handleRowModesModelChange = (newRowModesModel) => {
    setRowModesModel(newRowModesModel);
  };

  return (
		<Box>
    <Box
			sx={{
    		'& .MuiDataGrid-cell:hover': {
    		  color: 'primary.main',
				},
        height: 500,
        width: '100%',
				background: '#fff',
        '& .actions': {
          color: 'text.secondary',
        },
        '& .textPrimary': {
          color: 'text.primary',
        },
        '& .MuiDataGrid-columnHeaders': {
            backgroundColor: '#f0f0f0',
            padding: '0px 0px',
       	},
       	'& .MuiDataGrid-columnHeaderTitle': {
            fontSize: '0.875rem',
       	},
      }}
    >
      <DataGrid
        rows={rows}
        columns={columnsData}
        editMode="row"
				initialState={{
					density: 'compact'
				}}
        rowModesModel={rowModesModel}
        onRowModesModelChange={handleRowModesModelChange}
        onRowEditStop={handleRowEditStop}
        processRowUpdate={processRowUpdate}
				loading={false}
       	slots={{
          toolbar: CustomToolbar,
        }}
        slotProps={{
          toolbar: { setRows, setRowModesModel, showCustomButton  },
					loadingOverlay: {
            variant: 'skeleton',
            noRowsVariant: 'skeleton',
          },
        }}
        renderCell={(params) => (
          <>
                <Box sx={{ padding: 2, backgroundColor: '#f9f9f9' }}>
                  <Typography>{expandedRows[params.id]?.status}</Typography>
                </Box>
          </>
        )}
      />
    </Box>
		<>
			{ activeWorkflow.row &&
    		<Box sx={{ padding: 2, backgroundColor: '#f9f9f9', height: 240, overflow: 'auto' }}>
     			<Typography>{activeWorkflow?.status}</Typography>
     		</Box>
			}
   	</>
		</Box>
  );
}

