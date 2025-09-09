// Types for Agent Studio
export interface FlowNode {
  id: string;
  type: string;
  name: string;
  position: { x: number; y: number };
  data: Record<string, any>;
  connections: string[];
}

export interface NodeType {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  defaultData: Record<string, any>;
}

export interface KnowledgeBase {
  id: string;
  name: string;
  url: string;
  type: 'api' | 'document' | 'database';
  status: 'active' | 'inactive' | 'error';
}

export interface Integration {
  id: string;
  name: string;
  type: 'crm' | 'erp' | 'llm' | 'api';
  description: string;
  icon: string;
  status: 'available' | 'connected' | 'error';
  config?: Record<string, any>;
}

export interface ChannelConfig {
  id: string;
  name: string;
  enabled: boolean;
  config: Record<string, any>;
}

export interface ABTestVariant {
  id: string;
  name: string;
  description: string;
  trafficPercentage: number;
  config: Record<string, any>;
}

// Demo Node Types
export const nodeTypes: NodeType[] = [
  {
    id: 'start-flow',
    name: 'Start Flow',
    description: 'Entry point for the conversation flow',
    icon: 'play_circle',
    category: 'Flow Control',
    defaultData: {
      trigger: 'user_message',
      welcomeMessage: 'Hello! How can I help you today?',
    },
  },
  {
    id: 'send-message',
    name: 'Send Message',
    description: 'Send a message to the user',
    icon: 'message',
    category: 'Communication',
    defaultData: {
      message: 'Thank you for your message.',
      messageType: 'text',
      delay: 0,
    },
  },
  {
    id: 'ask-question',
    name: 'Ask Question',
    description: 'Ask the user a question and wait for response',
    icon: 'question_answer',
    category: 'Communication',
    defaultData: {
      question: 'What would you like to know?',
      expectedResponse: 'text',
      timeout: 30,
      fallbackMessage: 'I didn\'t receive a response. How else can I help?',
    },
  },
  {
    id: 'set-entity',
    name: 'Set Entity',
    description: 'Extract and store information from user input',
    icon: 'data_object',
    category: 'Data Processing',
    defaultData: {
      entityName: 'user_preference',
      extractionRule: 'regex',
      defaultValue: '',
      required: false,
    },
  },
  {
    id: 'api-call',
    name: 'API Call',
    description: 'Make an external API call',
    icon: 'api',
    category: 'Integration',
    defaultData: {
      endpoint: 'https://api.example.com/data',
      method: 'GET',
      headers: {},
      body: {},
      timeout: 5000,
    },
  },
  {
    id: 'conditional-logic',
    name: 'Conditional Logic',
    description: 'Add conditional branching to the flow',
    icon: 'call_split',
    category: 'Flow Control',
    defaultData: {
      condition: 'entity.user_preference == "yes"',
      trueBranch: '',
      falseBranch: '',
    },
  },
  {
    id: 'database-query',
    name: 'Database Query',
    description: 'Query a database for information',
    icon: 'storage',
    category: 'Data Processing',
    defaultData: {
      query: 'SELECT * FROM users WHERE id = ?',
      parameters: [],
      timeout: 3000,
    },
  },
  {
    id: 'wait',
    name: 'Wait',
    description: 'Pause the flow for a specified time',
    icon: 'schedule',
    category: 'Flow Control',
    defaultData: {
      duration: 1000,
      unit: 'milliseconds',
    },
  },
];

// Demo Flow Nodes
export const flowNodes: FlowNode[] = [
  {
    id: 'node-1',
    type: 'start-flow',
    name: 'Start',
    position: { x: 100, y: 100 },
    data: {
      trigger: 'user_message',
      welcomeMessage: 'Hello! Welcome to our virtual assistant. How can I help you today?',
    },
    connections: ['node-2'],
  },
  {
    id: 'node-2',
    type: 'ask-question',
    name: 'Ask Intent',
    position: { x: 300, y: 100 },
    data: {
      question: 'What type of assistance do you need? (Support, Sales, Information)',
      expectedResponse: 'text',
      timeout: 30,
      fallbackMessage: 'I\'m here to help with Support, Sales, or Information. Which do you need?',
    },
    connections: ['node-3'],
  },
  {
    id: 'node-3',
    type: 'conditional-logic',
    name: 'Route Intent',
    position: { x: 500, y: 100 },
    data: {
      condition: 'response.toLowerCase().includes("support")',
      trueBranch: 'node-4',
      falseBranch: 'node-5',
    },
    connections: ['node-4', 'node-5'],
  },
  {
    id: 'node-4',
    type: 'send-message',
    name: 'Support Response',
    position: { x: 700, y: 50 },
    data: {
      message: 'I\'ll connect you with our support team. Please provide your account number.',
      messageType: 'text',
      delay: 0,
    },
    connections: [],
  },
  {
    id: 'node-5',
    type: 'send-message',
    name: 'Sales Response',
    position: { x: 700, y: 150 },
    data: {
      message: 'Great! I can help you with sales information. What product are you interested in?',
      messageType: 'text',
      delay: 0,
    },
    connections: [],
  },
];

// Demo Knowledge Base Data
export const knowledgeBases: KnowledgeBase[] = [
  {
    id: 'kb-1',
    name: 'Product Documentation',
    url: 'https://api.company.com/knowledge/products',
    type: 'api',
    status: 'active',
  },
  {
    id: 'kb-2',
    name: 'FAQ Database',
    url: 'https://api.company.com/knowledge/faq',
    type: 'api',
    status: 'active',
  },
  {
    id: 'kb-3',
    name: 'Training Manuals',
    url: 'https://docs.company.com/training',
    type: 'document',
    status: 'inactive',
  },
];

// Demo Integrations
export const integrations: Integration[] = [
  {
    id: 'int-1',
    name: 'Salesforce CRM',
    type: 'crm',
    description: 'Customer relationship management system',
    icon: 'cloud',
    status: 'connected',
    config: {
      apiKey: '***',
      instance: 'company.salesforce.com',
    },
  },
  {
    id: 'int-2',
    name: 'OpenAI GPT-4',
    type: 'llm',
    description: 'Large language model for natural language processing',
    icon: 'psychology',
    status: 'connected',
    config: {
      apiKey: '***',
      model: 'gpt-4',
      temperature: 0.7,
    },
  },
  {
    id: 'int-3',
    name: 'Zendesk Support',
    type: 'api',
    description: 'Customer support ticketing system',
    icon: 'support_agent',
    status: 'available',
  },
  {
    id: 'int-4',
    name: 'HubSpot Marketing',
    type: 'crm',
    description: 'Marketing automation platform',
    icon: 'campaign',
    status: 'available',
  },
  {
    id: 'int-5',
    name: 'Anthropic Claude',
    type: 'llm',
    description: 'AI assistant for complex reasoning',
    icon: 'smart_toy',
    status: 'available',
  },
];

// Demo Channel Configurations
export const channelConfigs: ChannelConfig[] = [
  {
    id: 'web-chat',
    name: 'Web Chat',
    enabled: true,
    config: {
      theme: 'light',
      position: 'bottom-right',
      welcomeMessage: 'Hello! How can I help you?',
    },
  },
  {
    id: 'voice',
    name: 'Voice',
    enabled: false,
    config: {
      language: 'en-US',
      voice: 'female',
      speed: 1.0,
    },
  },
  {
    id: 'email',
    name: 'Email',
    enabled: true,
    config: {
      fromAddress: 'assistant@company.com',
      signature: 'Best regards,\nVirtual Assistant',
    },
  },
  {
    id: 'social-media',
    name: 'Social Media',
    enabled: false,
    config: {
      platforms: ['facebook', 'twitter'],
      responseTime: 'within_1_hour',
    },
  },
];

// Demo A/B Test Variants
export const abTestVariants: ABTestVariant[] = [
  {
    id: 'variant-a',
    name: 'Control',
    description: 'Original conversation flow',
    trafficPercentage: 50,
    config: {
      welcomeMessage: 'Hello! How can I help you today?',
      responseStyle: 'formal',
    },
  },
  {
    id: 'variant-b',
    name: 'Friendly Tone',
    description: 'More casual and friendly approach',
    trafficPercentage: 25,
    config: {
      welcomeMessage: 'Hi there! 👋 What can I do for you?',
      responseStyle: 'casual',
    },
  },
  {
    id: 'variant-c',
    name: 'Professional',
    description: 'More professional and detailed responses',
    trafficPercentage: 25,
    config: {
      welcomeMessage: 'Welcome to our service. How may I assist you today?',
      responseStyle: 'professional',
    },
  },
];

// Mock API functions
export const fetchNodeTypes = async (): Promise<NodeType[]> => {
  await new Promise(resolve => setTimeout(resolve, 200));
  return nodeTypes;
};

export const fetchFlowNodes = async (): Promise<FlowNode[]> => {
  await new Promise(resolve => setTimeout(resolve, 300));
  return flowNodes;
};

export const fetchKnowledgeBases = async (): Promise<KnowledgeBase[]> => {
  await new Promise(resolve => setTimeout(resolve, 150));
  return knowledgeBases;
};

export const fetchIntegrations = async (): Promise<Integration[]> => {
  await new Promise(resolve => setTimeout(resolve, 250));
  return integrations;
};

export const fetchChannelConfigs = async (): Promise<ChannelConfig[]> => {
  await new Promise(resolve => setTimeout(resolve, 100));
  return channelConfigs;
};

export const fetchABTestVariants = async (): Promise<ABTestVariant[]> => {
  await new Promise(resolve => setTimeout(resolve, 180));
  return abTestVariants;
}; 