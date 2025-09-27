'use client';
import { useState } from "react";
import { Chip, Card, CardContent, CardActions, Button, Typography, Box } from "@mui/material";
import Link from 'next/link';
import settings from 'settings/config';
import PersonIcon from '@mui/icons-material/Person';
import { agents } from 'settings/agents';

const pastelColors = [
  '#DAE8FC', // Light Pink
  '#D5E8D4', // Light Blue
  '#98FB98', // Pale Green
  '#FFD700', // Light Gold
  '#E6E6FA', // Lavender
  '#F0E68C', // Khaki
  '#D3D3D3', // Light Grey
];

const AgentChip = ({ agent, onDelete }) => {
	const item = agents.find(item => item.id === agent);
	console.log('item = ', item);
	if (!item) return null;
  return (
    <Chip
      label={item.title} // Use item.name from the JSON
      icon={item.icon}
      onDelete={onDelete ? () => onDelete(item) : undefined}
      style={{
        backgroundColor: item.backgroundColor,
        borderColor: item.borderColor,
        border: `0px solid ${item.borderColor}`,
        color: item.textColor,
        textTransform: 'none',
				padding: 0,
				marginRight: '8px', marginTop: '4px'
      }}
    />
  );
};

const Agent = ({ agent }) => {

  const { title, description, primaryAction, secondaryAction, members, usecase } = agent;

	const handleDelete = (agent) => {
		console.log(`Deleting agent: ${agent.name} (ID: ${agent.id})`);
	}; 

  return (
    <Box
      sx={{
        display: "flex",
				width: "100%",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Card
				elevation={0}
        sx={{
					width: "100%",
          borderRadius: 4,
					border: '3px solid #aaa',
          padding: 2,
          textAlign: "center",
          backgroundColor: "#fff",
        }}
      >
        <CardContent>
          <Typography
            variant="h6"
						align="left"
            component="div"
            sx={{
              fontWeight: "bold",
              marginBottom: 1,
            }}
          >
            {title}
          </Typography>
          <Typography
            variant="body1"
						align="left"
            sx={{
							backgroundColor: "#eee",
							p: 2,
							overflow: 'auto',
							height: '100px',
							borderRadius: 2,
              marginBottom: 1,
            }}
          >
            {description}
          </Typography>
					{
						members &&
						<Box sx={{height: '70px'}}> 
						{
						members?.map((item, index) => (
						       <AgentChip
										 agent={item}
     						     key={index}
     						     />
     				))}
						</Box>
				}
        </CardContent>
				<Typography
            variant="body1"
						align="left"
            sx={{
							overflow: 'auto',
							borderRadius: 2,
            }}
          >
            {usecase}
        </Typography>
        <CardActions sx={{ justifyContent: "space-evenly" }}>
          <Button
						component={Link}
						passHref
            variant="contained"
            sx={{
							px: 4, 
							width: '50%',
            	backgroundColor: settings.theme.primaryButtonColor,
							borderColor: settings.theme.primaryButtonBorderColor,
							border: `2px solid ${settings.theme.primaryButtonBorderColor}`,
							color: settings.theme.primaryButtonTextColor,
							fontWeight: 'bold',
							textTransform: 'none',
							boxShadow: 'none',
              borderRadius: 20,
              '&:hover': {
                backgroundColor: "#99ccff",
              },
            }}
						href={agent.url}
          >
            {primaryAction.label}
          </Button>
          <Button
						component={Link}
						passHref
            sx={{
							px: 4, 
							width: '50%',
            	backgroundColor: settings.theme.secondaryButtonColor,
							borderColor: settings.theme.secondaryButtonBorderColor,
							border: `2px solid ${settings.theme.secondaryButtonBorderColor}`,
							color: settings.theme.secondaryButtonTextColor,
            	fontWeight: 'bold',
							textTransform: 'none',
							boxShadow: 'none',
              borderRadius: 20,
              '&:hover': {
                backgroundColor: "#99ccff",
              },
            }}
						variant="contained"
						href={agent.url}
          >
            {secondaryAction.label}
          </Button>
        </CardActions>
      </Card>
    </Box>
  );
};

export default Agent;
