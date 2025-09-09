'use client';
import React from 'react';
import { 
  Chip, 
  Card, 
  CardContent, 
  CardActions, 
  Button, 
  Typography, 
  Box,
  BoxProps
} from '@mui/material';
import Link from 'next/link';
import { AgentsCustomizations } from './customizations';

export interface AgentMember {
  id: string;
  title: string;
  icon?: React.ComponentType<any>;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
}

export interface AgentAction {
  label: string;
  url: string;
  variant?: 'text' | 'outlined' | 'contained';
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
}

export interface Agent {
  id: string;
  title: string;
  description: string;
  usecase?: string;
  members?: string[]; // Array of member IDs
  primaryAction: AgentAction;
  secondaryAction: AgentAction;
  url: string;
  disabled?: boolean;
}

export interface AgentsProps {
  /**
   * The variant of the agents component
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * The agents to display
   */
  agents: Agent[];
  /**
   * The available agent members
   */
  agentMembers?: AgentMember[];
  /**
   * Whether to show member chips
   * @default true
   */
  showMembers?: boolean;
  /**
   * Whether to show use case
   * @default true
   */
  showUseCase?: boolean;
  /**
   * Whether to center the cards
   * @default true
   */
  centered?: boolean;
  /**
   * Callback when an agent is clicked
   */
  onAgentClick?: (agent: Agent) => void;
  /**
   * Callback when a member is deleted
   */
  onMemberDelete?: (member: AgentMember) => void;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  showMembers: true,
  showUseCase: true,
  centered: true,
};

const AgentChip: React.FC<{
  member: AgentMember;
  onDelete?: (member: AgentMember) => void;
  customizations: any;
}> = ({ member, onDelete, customizations }) => {
  return (
    <Chip
      label={member.title}
      icon={member.icon ? <member.icon /> : undefined}
      onDelete={onDelete ? () => onDelete(member) : undefined}
      sx={{
        ...customizations.chip,
        backgroundColor: member.backgroundColor || customizations.chip.backgroundColor,
        borderColor: member.borderColor || customizations.chip.borderColor,
        color: member.textColor || customizations.chip.color,
      }}
    />
  );
};

const AgentCard: React.FC<{
  agent: Agent;
  agentMembers?: AgentMember[];
  showMembers: boolean;
  showUseCase: boolean;
  onAgentClick?: (agent: Agent) => void;
  onMemberDelete?: (member: AgentMember) => void;
  customizations: any;
}> = ({ 
  agent, 
  agentMembers = [], 
  showMembers, 
  showUseCase, 
  onAgentClick, 
  onMemberDelete,
  customizations 
}) => {
  const { title, description, primaryAction, secondaryAction, members, usecase } = agent;

  const handleCardClick = () => {
    onAgentClick?.(agent);
  };

  const getMemberById = (id: string) => {
    return agentMembers.find(member => member.id === id);
  };

  return (
    <Box sx={customizations.agentContainer}>
      <Card
        elevation={customizations.card.elevation}
        sx={customizations.card}
        onClick={handleCardClick}
      >
        <CardContent sx={customizations.cardContent}>
          <Typography
            variant="h6"
            align="left"
            component="div"
            sx={customizations.title}
          >
            {title}
          </Typography>
          <Typography
            variant="body1"
            align="left"
            sx={customizations.description}
          >
            {description}
          </Typography>
          {showMembers && members && (
            <Box sx={customizations.membersContainer}>
              {members.map((memberId, index) => {
                const member = getMemberById(memberId);
                if (!member) return null;
                return (
                  <AgentChip
                    key={index}
                    member={member}
                    onDelete={onMemberDelete}
                    customizations={customizations}
                  />
                );
              })}
            </Box>
          )}
        </CardContent>
        {showUseCase && usecase && (
          <Typography
            variant="body1"
            align="left"
            sx={customizations.useCase}
          >
            {usecase}
          </Typography>
        )}
        <CardActions sx={customizations.cardActions}>
          <Button
            component={Link}
            href={primaryAction.url}
            variant={primaryAction.variant || 'contained'}
            color={primaryAction.color || 'primary'}
            disabled={agent.disabled}
            sx={customizations.primaryButton}
          >
            {primaryAction.label}
          </Button>
          <Button
            component={Link}
            href={secondaryAction.url}
            variant={secondaryAction.variant || 'contained'}
            color={secondaryAction.color || 'secondary'}
            disabled={agent.disabled}
            sx={customizations.secondaryButton}
          >
            {secondaryAction.label}
          </Button>
        </CardActions>
      </Card>
    </Box>
  );
};

export const Agents: React.FC<AgentsProps> = (props) => {
  const {
    variant = defaultProps.variant,
    agents,
    agentMembers = [],
    showMembers = defaultProps.showMembers,
    showUseCase = defaultProps.showUseCase,
    centered = defaultProps.centered,
    onAgentClick,
    onMemberDelete,
    containerSx,
  } = props;

  const customizations = AgentsCustomizations[variant] || AgentsCustomizations.common;

  return (
    <Box 
      sx={{
        ...customizations.container,
        display: 'flex',
        flexDirection: 'column',
        alignItems: centered ? 'center' : 'flex-start',
        ...containerSx,
      }}
    >
      {agents.map((agent) => (
        <AgentCard
          key={agent.id}
          agent={agent}
          agentMembers={agentMembers}
          showMembers={showMembers}
          showUseCase={showUseCase}
          onAgentClick={onAgentClick}
          onMemberDelete={onMemberDelete}
          customizations={customizations}
        />
      ))}
    </Box>
  );
};

Agents.defaultProps = defaultProps;

export default Agents; 