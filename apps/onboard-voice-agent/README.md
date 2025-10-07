# Onboarding Agent Application

A user-friendly AI-powered onboarding agent application that allows small and medium enterprises to create custom onboarding agents with predefined templates.

## Features

### 🎯 Core Functionality
- **Dual-Pane Interface**: Agent view (left) and dynamic display panel (right)
- **Voice Interaction**: Speech-to-text and text-to-speech capabilities
- **Dynamic Display Panel**: Contextual visuals and options that update based on conversation
- **Progress Tracking**: Real-time progress indicators and data collection
- **Responsive Design**: Mobile-first design that works on all devices

### 🤖 Agent Capabilities
- **Multiple Question Types**: Text input, options, email, phone, etc.
- **Conditional Logic**: Smart question flow based on user responses
- **Slot Filling**: Automatic data collection and storage
- **Visual Feedback**: Dynamic display panel with icons and contextual information
- **Conversation History**: Complete session tracking and analytics

### 🎨 User Experience
- **Clean Interface**: Minimal, focused design for live conversations
- **Brand Customization**: Custom colors and branding support
- **Real-time Updates**: Instant visual feedback and progress updates
- **Accessibility**: Voice and text input options for all users

## Technology Stack

- **Framework**: Next.js 15 with App Router
- **UI Library**: Material-UI (MUI)
- **Database**: Supabase with Prisma ORM
- **Voice**: Web Speech API (Speech-to-Text & Text-to-Speech)
- **Styling**: MUI theming with custom brand colors

## Project Structure

```
src/app/onboard/[agentId]/
├── page.tsx                    # Main agent page (Server Component)
├── OnboardingAgentPage.tsx     # Client component with dual-pane layout
├── components/
│   ├── AgentView.tsx          # Left pane - agent avatar and progress
│   ├── DynamicPanel.tsx       # Right pane - contextual display
│   ├── ConversationControls.tsx # Bottom controls - input and voice
│   └── index.ts               # Component exports
└── hooks/
    └── useConversationFlow.ts # Conversation logic and voice handling
```

## Database Schema

The application uses a comprehensive database schema with the following key tables:

- **OBAgent**: Core agent configuration and settings
- **OBAgentQuestion**: Questions with conditional logic and display config
- **OBAgentSession**: Individual user sessions and progress tracking
- **OBAgentResponse**: Individual responses and validation
- **OBAgentAnalytics**: Performance metrics and insights
- **OBAgentTemplate**: Predefined templates for common use cases

## Getting Started

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start Development Server**:
   ```bash
   npm run dev
   ```

3. **Access the Agent**:
   Visit `http://localhost:3000/onboard/test-agent` to see the onboarding agent in action.

## Usage Examples

### Basic Agent Configuration
```typescript
const agentConfig = {
  name: 'Acme Welcome Guide',
  type: 'onboarding',
  configuration: {
    personality: 'friendly',
    tone: 'professional',
    voiceEnabled: true,
  },
  questions: [
    {
      question: 'What is your primary goal?',
      type: 'options',
      options: [
        { label: 'Analytics', value: 'analytics' },
        { label: 'Marketing', value: 'marketing' }
      ]
    }
  ]
};
```

### Dynamic Panel States
The display panel supports multiple states:
- **Options**: Multiple choice questions with buttons
- **Text Input**: Single-line text input with validation
- **Confirmation**: Success feedback with collected data
- **RAG Snippet**: Knowledge retrieval with contextual information

## Voice Features

- **Speech Recognition**: Real-time voice input processing
- **Text-to-Speech**: Natural voice responses from the agent
- **Visual Indicators**: Clear status indicators for listening/speaking states
- **Fallback Support**: Text input when voice is unavailable

## Customization

### Brand Colors
```typescript
brandColors: {
  primary: '#4f46e5',
  secondary: '#7c3aed', 
  accent: '#ec4899'
}
```

### Display Panel Configuration
```typescript
displayConfig: {
  title: 'What\'s your main goal?',
  subtitle: 'Select your primary use case',
  visual: 'goal-icon'
}
```

## Future Enhancements

- [ ] Dashboard for agent creation and management
- [ ] Template library with predefined flows
- [ ] Advanced analytics and reporting
- [ ] Multi-language support
- [ ] Video agent capabilities
- [ ] Integration with external systems
- [ ] Advanced conditional logic builder
- [ ] Real-time collaboration features

## Contributing

This is a standalone application focused on the end-user onboarding experience. The codebase follows Next.js best practices with clear separation between server and client components.

## License

Part of the Gentic AI platform - proprietary software.
