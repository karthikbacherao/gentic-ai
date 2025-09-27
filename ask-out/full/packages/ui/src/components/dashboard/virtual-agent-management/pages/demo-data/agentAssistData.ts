export interface TranscriptMessage {
  id: string;
  speaker: 'Agent' | 'Customer';
  message: string;
  timestamp: string;
  sentiment?: 'positive' | 'negative' | 'neutral' | 'frustrated';
}

export interface KnowledgeCard {
  id: string;
  title: string;
  content: string;
  triggerKeywords: string[];
  priority: 'high' | 'medium' | 'low';
  category: string;
}

export interface ComplianceItem {
  id: string;
  text: string;
  isCompleted: boolean;
  isRequired: boolean;
  category: string;
}

export interface CallSummary {
  customerName: string;
  issue: string;
  resolution: string;
  followUp: string;
  agentName: string;
  callDuration: string;
  summary: string;
}

// Mock data
export const mockTranscript: TranscriptMessage[] = [
  {
    id: '1',
    speaker: 'Customer',
    message: 'Hi, I need to cancel my subscription because I\'m not using it anymore.',
    timestamp: '14:32:15',
    sentiment: 'neutral'
  },
  {
    id: '2',
    speaker: 'Agent',
    message: 'I understand you want to cancel your subscription. I\'d be happy to help you with that. Before we proceed, could you please confirm your account number?',
    timestamp: '14:32:45',
    sentiment: 'positive'
  },
  {
    id: '3',
    speaker: 'Customer',
    message: 'Sure, it\'s 123456789.',
    timestamp: '14:33:02',
    sentiment: 'neutral'
  },
  {
    id: '4',
    speaker: 'Agent',
    message: 'Thank you. I can see your account. I notice you\'ve been with us for 2 years. Before we cancel, I\'d like to offer you our retention package which includes 3 months of premium features at 50% off. Would you be interested?',
    timestamp: '14:33:20',
    sentiment: 'positive'
  },
  {
    id: '5',
    speaker: 'Customer',
    message: 'Actually, that sounds interesting. What exactly is included in the premium features?',
    timestamp: '14:33:45',
    sentiment: 'positive'
  },
  {
    id: '6',
    speaker: 'Agent',
    message: 'Great! The premium features include unlimited storage, priority support, advanced analytics, and exclusive content. Normally it\'s $29.99/month, but with the retention offer, it\'s only $14.99 for the next 3 months.',
    timestamp: '14:34:10',
    sentiment: 'positive'
  },
  {
    id: '7',
    speaker: 'Customer',
    message: 'That does sound good. I think I\'ll take that offer instead of canceling.',
    timestamp: '14:34:35',
    sentiment: 'positive'
  },
  {
    id: '8',
    speaker: 'Agent',
    message: 'Excellent choice! I\'ll apply the retention package to your account right now. You\'ll see the new rate on your next billing cycle. Is there anything else I can help you with today?',
    timestamp: '14:35:00',
    sentiment: 'positive'
  }
];

export const mockKnowledgeCards: KnowledgeCard[] = [
  {
    id: '1',
    title: 'Account Cancellation Retention',
    content: 'When a customer mentions wanting to cancel their account, offer our retention package which includes 3 months of premium features at 50% off. Highlight the value and ask about their specific concerns.',
    triggerKeywords: ['cancel', 'cancellation', 'close account', 'terminate'],
    priority: 'high',
    category: 'Retention'
  },
  {
    id: '2',
    title: 'Premium Features Upsell',
    content: 'When customer shows interest in premium features, explain the benefits: unlimited storage, priority support, advanced analytics, and exclusive content. Offer the current promotional rate.',
    triggerKeywords: ['premium', 'features', 'upgrade', 'benefits'],
    priority: 'medium',
    category: 'Upsell'
  },
  {
    id: '3',
    title: 'Identity Verification',
    content: 'Always verify customer identity before discussing account details. Ask for account number, email, or last 4 digits of payment method. Never share sensitive information without verification.',
    triggerKeywords: ['account', 'verify', 'identity', 'confirm'],
    priority: 'high',
    category: 'Security'
  }
];

export const mockComplianceChecklist: ComplianceItem[] = [
  {
    id: '1',
    text: 'Confirm customer identity',
    isCompleted: true,
    isRequired: true,
    category: 'Security'
  },
  {
    id: '2',
    text: 'State recording disclosure',
    isCompleted: false,
    isRequired: true,
    category: 'Legal'
  },
  {
    id: '3',
    text: 'Verify account ownership',
    isCompleted: true,
    isRequired: true,
    category: 'Security'
  },
  {
    id: '4',
    text: 'Explain resolution steps',
    isCompleted: true,
    isRequired: false,
    category: 'Service'
  },
  {
    id: '5',
    text: 'Confirm customer satisfaction',
    isCompleted: false,
    isRequired: false,
    category: 'Service'
  }
];

export const mockCallSummary: CallSummary = {
  customerName: 'John Smith',
  issue: 'Customer wanted to cancel subscription due to lack of usage',
  resolution: 'Offered and applied retention package with 50% off premium features for 3 months',
  followUp: 'None required - customer satisfied with retention offer',
  agentName: 'Sarah Johnson',
  callDuration: '3 minutes 25 seconds',
  summary: `Customer: John Smith
Issue: Customer wanted to cancel subscription due to lack of usage
Resolution: Offered and applied retention package with 50% off premium features for 3 months
Follow-up Required: None required - customer satisfied with retention offer
Agent: Sarah Johnson
Duration: 3 minutes 25 seconds`
};

// Mock API functions
export const fetchLiveTranscript = async (): Promise<TranscriptMessage[]> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return mockTranscript;
};

export const fetchKnowledgeCards = async (): Promise<KnowledgeCard[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return mockKnowledgeCards;
};

export const fetchComplianceChecklist = async (): Promise<ComplianceItem[]> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return mockComplianceChecklist;
};

export const fetchCallSummary = async (): Promise<CallSummary> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  return mockCallSummary;
};

// Real-time simulation functions
export const simulateNewMessage = (): TranscriptMessage => {
  const messages = [
    'Thank you so much for your help today!',
    'I really appreciate the discount offer.',
    'This has been very helpful.',
    'I\'m glad I called instead of just canceling online.'
  ];
  
  return {
    id: Date.now().toString(),
    speaker: 'Customer',
    message: messages[Math.floor(Math.random() * messages.length)],
    timestamp: new Date().toLocaleTimeString(),
    sentiment: 'positive'
  };
};

export const getCurrentSentiment = (transcript: TranscriptMessage[]): string => {
  const recentMessages = transcript.slice(-3);
  const sentimentCounts = recentMessages.reduce((acc, msg) => {
    if (msg.sentiment) {
      acc[msg.sentiment] = (acc[msg.sentiment] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  if (sentimentCounts.positive > sentimentCounts.negative) return 'Positive';
  if (sentimentCounts.negative > sentimentCounts.positive) return 'Negative';
  if (sentimentCounts.frustrated) return 'Frustrated';
  return 'Neutral';
}; 