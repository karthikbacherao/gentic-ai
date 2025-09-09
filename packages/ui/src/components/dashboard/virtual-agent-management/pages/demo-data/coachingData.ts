export interface AgentScorecard {
  id: string;
  name: string;
  avatar?: string;
  performance: {
    csatScore: number; // Customer Satisfaction Score (1-5)
    fcrRate: number; // First Call Resolution Rate (%)
    complianceScore: number; // Compliance Score (%)
    aht: number; // Average Handle Time (seconds)
    acw: number; // After Call Work (seconds)
    callsHandled: number;
    escalations: number;
    upsells: number;
  };
  trends: {
    csatTrend: number[]; // Weekly CSAT scores
    fcrTrend: number[]; // Weekly FCR rates
    complianceTrend: number[]; // Weekly compliance scores
  };
  coachingOpportunities: CoachingOpportunity[];
}

export interface CoachingOpportunity {
  id: string;
  date: string;
  customerId: string;
  interactionSnippet: string;
  reason: string;
  severity: 'low' | 'medium' | 'high';
  category: 'upsell' | 'compliance' | 'procedure' | 'communication' | 'technical';
  resolved: boolean;
  agentId: string;
  agentName: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  avatar?: string;
  score: number;
  metric: string;
  rank: number;
}

export interface AchievementBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: 'performance' | 'milestone' | 'specialty' | 'recognition';
  criteria: string;
  earned: boolean;
  earnedDate?: string;
  progress?: number; // 0-100 for progress-based badges
  maxProgress?: number;
}

// Mock data for agent scorecards
export const agentScorecardsData: AgentScorecard[] = [
  {
    id: '1',
    name: 'Sarah Johnson',
    avatar: '/static/images/avatar/1.jpg',
    performance: {
      csatScore: 4.8,
      fcrRate: 89,
      complianceScore: 96,
      aht: 230,
      acw: 45,
      callsHandled: 156,
      escalations: 3,
      upsells: 12,
    },
    trends: {
      csatTrend: [4.2, 4.5, 4.7, 4.6, 4.8, 4.9, 4.8],
      fcrTrend: [82, 85, 87, 86, 88, 89, 90],
      complianceTrend: [92, 94, 95, 93, 96, 97, 96],
    },
    coachingOpportunities: [
      {
        id: '1',
        date: '2024-01-14',
        customerId: 'CUST_12345',
        interactionSnippet: 'Customer: "I want to cancel my subscription." Agent: "I understand. Let me process that for you."',
        reason: 'Missed upsell opportunity - could have offered retention options',
        severity: 'medium',
        category: 'upsell',
        resolved: false,
        agentId: '1',
        agentName: 'Sarah Johnson',
      },
      {
        id: '2',
        date: '2024-01-13',
        customerId: 'CUST_67890',
        interactionSnippet: 'Agent: "Your account number is 123456789."',
        reason: 'Shared sensitive information without verification',
        severity: 'high',
        category: 'compliance',
        resolved: true,
        agentId: '1',
        agentName: 'Sarah Johnson',
      },
    ],
  },
  {
    id: '2',
    name: 'Mike Chen',
    avatar: '/static/images/avatar/2.jpg',
    performance: {
      csatScore: 4.6,
      fcrRate: 85,
      complianceScore: 94,
      aht: 280,
      acw: 52,
      callsHandled: 142,
      escalations: 8,
      upsells: 8,
    },
    trends: {
      csatTrend: [4.0, 4.3, 4.4, 4.5, 4.6, 4.7, 4.6],
      fcrTrend: [78, 81, 83, 84, 85, 86, 85],
      complianceTrend: [90, 92, 93, 94, 95, 94, 94],
    },
    coachingOpportunities: [
      {
        id: '3',
        date: '2024-01-14',
        customerId: 'CUST_11111',
        interactionSnippet: 'Customer: "This is taking too long!" Agent: "I\'m working as fast as I can."',
        reason: 'Poor empathy response to frustrated customer',
        severity: 'medium',
        category: 'communication',
        resolved: false,
        agentId: '2',
        agentName: 'Mike Chen',
      },
    ],
  },
  {
    id: '3',
    name: 'Emily Davis',
    avatar: '/static/images/avatar/3.jpg',
    performance: {
      csatScore: 4.9,
      fcrRate: 92,
      complianceScore: 98,
      aht: 210,
      acw: 38,
      callsHandled: 168,
      escalations: 1,
      upsells: 18,
    },
    trends: {
      csatTrend: [4.5, 4.7, 4.8, 4.9, 4.8, 4.9, 4.9],
      fcrTrend: [88, 90, 91, 92, 93, 92, 92],
      complianceTrend: [95, 96, 97, 98, 99, 98, 98],
    },
    coachingOpportunities: [],
  },
  {
    id: '4',
    name: 'David Wilson',
    avatar: '/static/images/avatar/4.jpg',
    performance: {
      csatScore: 4.7,
      fcrRate: 88,
      complianceScore: 95,
      aht: 260,
      acw: 48,
      callsHandled: 134,
      escalations: 4,
      upsells: 10,
    },
    trends: {
      csatTrend: [4.3, 4.5, 4.6, 4.7, 4.8, 4.7, 4.7],
      fcrTrend: [84, 86, 87, 88, 89, 88, 88],
      complianceTrend: [92, 93, 94, 95, 96, 95, 95],
    },
    coachingOpportunities: [
      {
        id: '4',
        date: '2024-01-12',
        customerId: 'CUST_22222',
        interactionSnippet: 'Agent: "Let me try a different approach to fix this."',
        reason: 'Did not follow standard troubleshooting procedure',
        severity: 'low',
        category: 'procedure',
        resolved: false,
        agentId: '4',
        agentName: 'David Wilson',
      },
    ],
  },
  {
    id: '5',
    name: 'Jessica Brown',
    avatar: '/static/images/avatar/5.jpg',
    performance: {
      csatScore: 4.5,
      fcrRate: 91,
      complianceScore: 93,
      aht: 195,
      acw: 42,
      callsHandled: 189,
      escalations: 2,
      upsells: 15,
    },
    trends: {
      csatTrend: [4.1, 4.3, 4.4, 4.5, 4.6, 4.5, 4.5],
      fcrTrend: [87, 89, 90, 91, 92, 91, 91],
      complianceTrend: [90, 91, 92, 93, 94, 93, 93],
    },
    coachingOpportunities: [
      {
        id: '5',
        date: '2024-01-11',
        customerId: 'CUST_33333',
        interactionSnippet: 'Customer: "What\'s the best plan for me?" Agent: "I think the premium plan is good."',
        reason: 'Generic recommendation without understanding customer needs',
        severity: 'medium',
        category: 'communication',
        resolved: true,
        agentId: '5',
        agentName: 'Jessica Brown',
      },
    ],
  },
];

// Mock data for leaderboards
export const leaderboardsData = {
  csat: [
    { id: '3', name: 'Emily Davis', avatar: '/static/images/avatar/3.jpg', score: 4.9, metric: 'CSAT', rank: 1 },
    { id: '1', name: 'Sarah Johnson', avatar: '/static/images/avatar/1.jpg', score: 4.8, metric: 'CSAT', rank: 2 },
    { id: '4', name: 'David Wilson', avatar: '/static/images/avatar/4.jpg', score: 4.7, metric: 'CSAT', rank: 3 },
    { id: '5', name: 'Jessica Brown', avatar: '/static/images/avatar/5.jpg', score: 4.5, metric: 'CSAT', rank: 4 },
    { id: '2', name: 'Mike Chen', avatar: '/static/images/avatar/2.jpg', score: 4.6, metric: 'CSAT', rank: 5 },
  ],
  fcr: [
    { id: '3', name: 'Emily Davis', avatar: '/static/images/avatar/3.jpg', score: 92, metric: 'FCR', rank: 1 },
    { id: '5', name: 'Jessica Brown', avatar: '/static/images/avatar/5.jpg', score: 91, metric: 'FCR', rank: 2 },
    { id: '1', name: 'Sarah Johnson', avatar: '/static/images/avatar/1.jpg', score: 89, metric: 'FCR', rank: 3 },
    { id: '4', name: 'David Wilson', avatar: '/static/images/avatar/4.jpg', score: 88, metric: 'FCR', rank: 4 },
    { id: '2', name: 'Mike Chen', avatar: '/static/images/avatar/2.jpg', score: 85, metric: 'FCR', rank: 5 },
  ],
  callsHandled: [
    { id: '5', name: 'Jessica Brown', avatar: '/static/images/avatar/5.jpg', score: 189, metric: 'Calls', rank: 1 },
    { id: '3', name: 'Emily Davis', avatar: '/static/images/avatar/3.jpg', score: 168, metric: 'Calls', rank: 2 },
    { id: '1', name: 'Sarah Johnson', avatar: '/static/images/avatar/1.jpg', score: 156, metric: 'Calls', rank: 3 },
    { id: '2', name: 'Mike Chen', avatar: '/static/images/avatar/2.jpg', score: 142, metric: 'Calls', rank: 4 },
    { id: '4', name: 'David Wilson', avatar: '/static/images/avatar/4.jpg', score: 134, metric: 'Calls', rank: 5 },
  ],
};

// Mock data for achievement badges
export const achievementBadgesData: AchievementBadge[] = [
  {
    id: '1',
    name: 'FCR Champion',
    description: 'Achieved 90%+ First Call Resolution rate for 3 consecutive weeks',
    icon: '🎯',
    category: 'performance',
    criteria: '90% FCR for 3 weeks',
    earned: true,
    earnedDate: '2024-01-10',
  },
  {
    id: '2',
    name: 'CSAT Star',
    description: 'Maintained 4.8+ CSAT score for 2 consecutive weeks',
    icon: '⭐',
    category: 'performance',
    criteria: '4.8+ CSAT for 2 weeks',
    earned: true,
    earnedDate: '2024-01-08',
  },
  {
    id: '3',
    name: '100 Calls Handled',
    description: 'Successfully handled 100 customer interactions',
    icon: '📞',
    category: 'milestone',
    criteria: '100 calls handled',
    earned: true,
    earnedDate: '2024-01-05',
  },
  {
    id: '4',
    name: 'Upsell Master',
    description: 'Achieved 10+ successful upsells in a single week',
    icon: '💰',
    category: 'performance',
    criteria: '10+ upsells in 1 week',
    earned: false,
    progress: 8,
    maxProgress: 10,
  },
  {
    id: '5',
    name: 'Compliance Expert',
    description: 'Maintained 98%+ compliance score for 4 consecutive weeks',
    icon: '🛡️',
    category: 'performance',
    criteria: '98% compliance for 4 weeks',
    earned: false,
    progress: 75,
    maxProgress: 100,
  },
  {
    id: '6',
    name: 'Speed Demon',
    description: 'Achieved average handle time under 3 minutes for 1 week',
    icon: '⚡',
    category: 'performance',
    criteria: 'AHT < 3 minutes for 1 week',
    earned: true,
    earnedDate: '2024-01-12',
  },
  {
    id: '7',
    name: 'Team Player',
    description: 'Helped 5+ colleagues with escalations in a single week',
    icon: '🤝',
    category: 'recognition',
    criteria: '5+ escalations helped',
    earned: false,
    progress: 3,
    maxProgress: 5,
  },
  {
    id: '8',
    name: '500 Calls Handled',
    description: 'Successfully handled 500 customer interactions',
    icon: '🏆',
    category: 'milestone',
    criteria: '500 calls handled',
    earned: false,
    progress: 156,
    maxProgress: 500,
  },
];

// Mock API functions
export const fetchAgentScorecards = async (): Promise<AgentScorecard[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return agentScorecardsData;
};

export const fetchLeaderboards = async () => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return leaderboardsData;
};

export const fetchAchievementBadges = async (): Promise<AchievementBadge[]> => {
  await new Promise(resolve => setTimeout(resolve, 250));
  return achievementBadgesData;
}; 