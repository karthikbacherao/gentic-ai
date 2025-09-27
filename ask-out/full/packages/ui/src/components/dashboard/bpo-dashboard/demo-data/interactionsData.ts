// Synthetic recent customer interactions data for BPO Dashboard demo

export const interactionsData = [
  {
    interactionId: 'I1001',
    customerId: 'C1001',
    agentName: 'Alice Johnson',
    type: 'Call',
    dateTime: '2024-06-27 13:45',
    duration: '00:08:30',
    csat: 2,
    sentiment: 'negative',
    keywords: ['billing', 'refund'],
    transcriptSummary: 'Customer called about a delayed refund. Expressed frustration. Agent explained process and escalated.'
  },
  {
    interactionId: 'I1002',
    customerId: 'C1002',
    agentName: 'Bob Smith',
    type: 'Chat',
    dateTime: '2024-06-27 12:30',
    duration: '00:05:10',
    csat: 1,
    sentiment: 'negative',
    keywords: ['cancel', 'subscription'],
    transcriptSummary: 'Customer wanted to cancel subscription. Agent provided steps, but customer was dissatisfied.'
  },
  {
    interactionId: 'I1003',
    customerId: 'C1003',
    agentName: 'Carlos Rivera',
    type: 'Email',
    dateTime: '2024-06-27 11:10',
    duration: '—',
    csat: 3,
    sentiment: 'neutral',
    keywords: ['technical', 'glitch'],
    transcriptSummary: 'Customer reported a technical glitch. Agent responded with troubleshooting steps.'
  },
  {
    interactionId: 'I1004',
    customerId: 'C1004',
    agentName: 'Diana Lee',
    type: 'Call',
    dateTime: '2024-06-27 10:50',
    duration: '00:06:20',
    csat: 4,
    sentiment: 'positive',
    keywords: ['support', 'feature'],
    transcriptSummary: 'Customer asked about a product feature. Agent provided detailed support and resolved the query.'
  },
  {
    interactionId: 'I1005',
    customerId: 'C1005',
    agentName: 'Eve Patel',
    type: 'Call',
    dateTime: '2024-06-27 09:20',
    duration: '00:07:15',
    csat: 2,
    sentiment: 'negative',
    keywords: ['wait', 'delay'],
    transcriptSummary: 'Customer complained about long wait time. Agent apologized and offered compensation.'
  },
]; 