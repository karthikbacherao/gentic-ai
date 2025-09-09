'use client';
import React from 'react';
import { Grid, Box, BoxProps } from '@mui/material';
import { AgentsListCustomizations } from './customizations';

export interface Agent {
  id: string;
  name: string;
  description?: string;
  avatar?: string;
  status?: 'online' | 'offline' | 'busy';
  [key: string]: any;
}

export interface AgentsListProps {
  /**
   * The variant of the agents list component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The agents to display
   */
  agents: Agent[];
  /**
   * The component to render for each agent
   */
  AgentComponent?: React.ComponentType<{ agent: Agent }>;
  /**
   * Grid breakpoints for responsive layout
   * @default { xs: 12, sm: 12, md: 6, lg: 4 }
   */
  gridBreakpoints?: {
    xs?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  /**
   * Whether to show a minimum height
   * @default true
   */
  showMinHeight?: boolean;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  gridBreakpoints: { xs: 12, sm: 12, md: 6, lg: 4 },
  showMinHeight: true,
};

export const AgentsList: React.FC<AgentsListProps> = (props) => {
  const {
    variant = defaultProps.variant,
    agents,
    AgentComponent,
    gridBreakpoints = defaultProps.gridBreakpoints,
    showMinHeight = defaultProps.showMinHeight,
    containerSx,
  } = props;

  const customizations = AgentsListCustomizations[variant] || AgentsListCustomizations.common;

  return (
    <Box
      sx={{
        ...customizations.container,
        ...(showMinHeight && customizations.minHeight),
        ...containerSx,
      }}
    >
      <Grid container spacing={customizations.gridSpacing}>
        {agents.map((agent, index) => (
          <Grid 
            item 
            component="div"
            key={agent.id || index}
            xs={gridBreakpoints.xs}
            sm={gridBreakpoints.sm}
            md={gridBreakpoints.md}
            lg={gridBreakpoints.lg}
            {...(gridBreakpoints.xl && { xl: gridBreakpoints.xl })}
          >
            {AgentComponent ? (
              <AgentComponent agent={agent} />
            ) : (
              <Box sx={customizations.agentItem}>
                <h3>{agent.name}</h3>
                {agent.description && <p>{agent.description}</p>}
              </Box>
            )}
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

AgentsList.defaultProps = defaultProps;

export default AgentsList; 