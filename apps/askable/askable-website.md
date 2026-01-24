# Askable Website - Messaging Documentation

| Version | Status | Last Updated |
|---------|--------|--------------|
| 0.1.0 | ✅ Production | January 2025 |

---

## Executive Summary

The Askable website messaging system is currently at version 0.1.0 and is fully operational in production. The platform provides a comprehensive customer-facing website experience with interactive voice demonstrations, value proposition messaging, industry-specific content, and waitlist functionality. The website successfully communicates Askable's core value proposition of transforming websites into intelligent voice AI channels, with a focus on multilingual support, knowledgeable responses, and 24/7 availability. While the core messaging and demo functionality is complete, the voice widget integration on the homepage is currently disabled, and there are opportunities to enhance conversion messaging, implement A/B testing, and improve the onboarding flow for better user engagement and lead generation.

---

## Detailed Overview

| Component | Status | Version | Key Features |
|-----------|--------|---------|--------------|
| **Homepage** | ✅ Production | 0.1.0 | Hero section, value propositions, solutions overview, industry focus, use cases, key capabilities, business impact, waitlist signup |
| **Voice Demo** | ✅ Production | 0.1.0 | Interactive voice demo drawer, AI agent conversation, multi-language support, email collection via function calling |
| **Industry Pages** | ✅ Production | 0.1.0 | BFSI, E-commerce, Travel, Real Estate pages with tailored messaging and hero sections |
| **Waitlist System** | ✅ Production | 0.1.0 | Email capture form, API integration, success/error messaging, form validation |
| **Voice Widget Integration** | ⚠️ Disabled | 0.1.0 | Widget code exists but commented out on homepage |
| **Conversion Messaging** | ⚠️ Partial | 0.1.0 | Basic CTAs implemented, lacks social proof, urgency messaging, ROI metrics |
| **A/B Testing** | ❌ Not Started | - | No testing framework implemented |
| **Onboarding Flow** | ❌ Not Started | - | No post-signup onboarding sequence |

---

## Features Roadmap

### Version 0.2.0 (Next Release)

| Feature | Priority | Status | Description | Implementation Details |
|---------|----------|--------|-------------|----------------------|
| **Voice Widget Activation** | High | ❌ Not Started | Enable voice widget on homepage for direct customer interaction | Uncomment widget script, configure agent ID, test integration |
| **Social Proof Integration** | High | ❌ Not Started | Add customer testimonials, logos, usage statistics to homepage | Create testimonials component, customer logo carousel, usage metrics display |
| **Enhanced Conversion Messaging** | High | ❌ Not Started | Add urgency messaging, ROI metrics, case studies to key sections | Create urgency banners, ROI calculator component, case study sections |
| **Post-Signup Onboarding** | Medium | ❌ Not Started | Email sequence and immediate next steps after waitlist signup | Email templates, demo access links, documentation links, personalized welcome |
| **Analytics Integration** | Medium | ❌ Not Started | Track user interactions, conversion funnels, demo usage | Google Analytics, custom event tracking, conversion goal setup |

### Version 0.3.0 (Future Release)

| Feature | Priority | Status | Description | Implementation Details |
|---------|----------|--------|-------------|----------------------|
| **A/B Testing Framework** | High | ❌ Not Started | Test different messaging variations, headlines, CTAs | A/B testing library integration, variant management, statistical analysis |
| **Personalized Messaging** | Medium | ❌ Not Started | Dynamic content based on user behavior, industry, referral source | User segmentation, dynamic content rendering, personalization engine |
| **Interactive Product Tour** | Medium | ❌ Not Started | Guided tour of Askable features and capabilities | Tour library integration, step-by-step walkthrough, feature highlights |
| **Live Chat Integration** | Low | ❌ Not Started | Real-time chat support for website visitors | Chat widget integration, support team connection, chat history |
| **Video Content** | Low | ❌ Not Started | Product demo videos, customer success stories, tutorial videos | Video hosting, video player components, video analytics |

---

## Detailed Feature Specifications

### Version 0.2.0 Features

#### 1. Voice Widget Activation

**Objective**: Enable the voice widget on the homepage to allow customers to interact directly with Askable without opening the demo drawer.

**Current State**: 
- Widget script is commented out in `src/app/page.tsx`
- Widget code exists and is functional (`askable-ws.js`)
- Agent configuration exists (`askable-phone-agent`)

**Implementation Requirements**:
- Uncomment the Script component in `src/app/page.tsx`
- Verify agent configuration is correct for homepage use
- Test widget functionality (connection, audio, conversation flow)
- Ensure widget doesn't interfere with demo drawer functionality
- Add widget positioning and styling customization
- Test on mobile and desktop devices
- Verify SRI hash is correct for the widget script

**Success Criteria**:
- Widget appears and functions correctly on homepage
- No conflicts with existing demo functionality
- Smooth user experience with both widget and demo options
- Mobile-responsive widget display

**Files to Modify**:
- `apps/askable/src/app/page.tsx` - Uncomment and configure widget
- `apps/askable/src/widget/askable-ws.tsx` - Verify homepage-specific behavior
- `apps/askable/public/sri-hashes.json` - Ensure hash is up-to-date

---

#### 2. Social Proof Integration

**Objective**: Build trust and credibility by showcasing customer success stories, testimonials, and usage statistics.

**Current State**: 
- No social proof elements on homepage
- Customer pages exist but not prominently featured

**Implementation Requirements**:
- **Testimonials Component**:
  - Create reusable testimonials component
  - Display 3-5 customer testimonials with names, companies, photos
  - Rotate testimonials or show multiple in carousel
  - Include star ratings if applicable
  
- **Customer Logo Carousel**:
  - Display logos of customers using Askable
  - Animated carousel or grid layout
  - Link to customer case study pages
  - Responsive design for mobile
  
- **Usage Statistics**:
  - Display key metrics (e.g., "X businesses using Askable", "Y conversations handled")
  - Real-time or regularly updated numbers
  - Visual counters with animation
  - Place in hero section or dedicated stats section

**Success Criteria**:
- Testimonials visible and engaging
- Customer logos displayed prominently
- Statistics are accurate and updated regularly
- Mobile-responsive design
- Improves conversion rate

**Files to Create**:
- `apps/askable/src/components/Testimonials.tsx`
- `apps/askable/src/components/CustomerLogos.tsx`
- `apps/askable/src/components/UsageStatistics.tsx`
- `apps/askable/src/components/homepage-2/StatsSection.tsx` (optional)

---

#### 3. Enhanced Conversion Messaging

**Objective**: Improve conversion rates by adding urgency, ROI metrics, and compelling case studies.

**Current State**: 
- Basic value propositions present
- No urgency messaging
- Limited ROI metrics
- No case studies displayed

**Implementation Requirements**:
- **Urgency Messaging**:
  - Limited-time offers or early access messaging
  - Countdown timers for special promotions
  - "Limited spots available" messaging
  - Seasonal or event-based urgency
  
- **ROI Metrics Display**:
  - Create ROI calculator component
  - Display average conversion rate improvements
  - Show cost savings vs. traditional support
  - Highlight time-to-value metrics
  - Industry-specific ROI examples
  
- **Case Study Sections**:
  - Create case study component
  - Display 2-3 detailed case studies
  - Include metrics (conversion rate, cost savings, customer satisfaction)
  - Link to full case study pages
  - Industry-specific case studies

**Success Criteria**:
- Urgency messaging creates sense of action
- ROI metrics are clear and compelling
- Case studies are detailed and credible
- Conversion rate improves measurably
- Mobile-responsive design

**Files to Create**:
- `apps/askable/src/components/UrgencyBanner.tsx`
- `apps/askable/src/components/ROICalculator.tsx`
- `apps/askable/src/components/CaseStudies.tsx`
- `apps/askable/src/components/homepage-2/ROISection.tsx` (enhance existing)

---

#### 4. Post-Signup Onboarding

**Objective**: Provide immediate value and next steps after customers join the waitlist.

**Current State**: 
- Waitlist signup only shows success message
- No follow-up communication
- No immediate next steps

**Implementation Requirements**:
- **Immediate On-Screen Actions**:
  - Show thank you message with next steps
  - Provide demo access link
  - Link to documentation or resources
  - Social media follow options
  
- **Email Sequence**:
  - Welcome email immediately after signup
  - Follow-up email with demo access and resources (day 1)
  - Educational email series (days 3, 7, 14)
  - Product updates and launch announcements
  
- **Personalized Welcome**:
  - Use customer's name in communications
  - Reference their industry if provided
  - Customize content based on signup source
  - Provide relevant resources based on interests

**Success Criteria**:
- Customers receive immediate value after signup
- Email open rates > 40%
- Email click-through rates > 10%
- Reduced time to first demo usage
- Improved customer engagement

**Files to Create/Modify**:
- `apps/askable/src/components/WaitlistSuccess.tsx` - Enhanced success screen
- `apps/askable/src/app/api/waitlist/route.ts` - Add email trigger
- Email templates in `apps/askable/src/lib/email-templates/`
- Email service integration for automated sequences

---

#### 5. Analytics Integration

**Objective**: Track user behavior, conversion funnels, and optimize messaging based on data.

**Current State**: 
- No analytics tracking implemented
- No conversion funnel analysis
- No user behavior tracking

**Implementation Requirements**:
- **Google Analytics Setup**:
  - Install Google Analytics 4
  - Configure custom events for key actions
  - Set up conversion goals (waitlist signup, demo usage)
  - Track page views and user flows
  
- **Custom Event Tracking**:
  - Track "Hear It In Action" button clicks
  - Track demo drawer opens/closes
  - Track voice demo interactions
  - Track waitlist form submissions
  - Track scroll depth and time on page
  
- **Conversion Funnel Analysis**:
  - Define funnel stages (visit → demo → signup)
  - Track drop-off points
  - Identify optimization opportunities
  - A/B test different funnel paths

**Success Criteria**:
- All key events tracked accurately
- Conversion funnel visible in analytics
- Data-driven insights for optimization
- Regular reporting and analysis
- Privacy-compliant tracking (GDPR, CCPA)

**Files to Create/Modify**:
- `apps/askable/src/lib/analytics.ts` - Analytics utility
- `apps/askable/src/app/layout.tsx` - Add GA script
- Event tracking in components (MainHero, WaitlistSignup, VoiceDemoDrawer)
- `apps/askable/next.config.mjs` - Configure analytics

---

### Version 0.3.0 Features

#### 1. A/B Testing Framework

**Objective**: Systematically test different messaging variations to optimize conversion rates.

**Implementation Requirements**:
- **Testing Library Integration**:
  - Integrate A/B testing library (e.g., Optimizely, VWO, or custom solution)
  - Create variant management system
  - Implement statistical significance testing
  - Set up experiment configuration UI
  
- **Test Variations**:
  - Headline variations ("Give Your Website a Voice" vs alternatives)
  - CTA button text and colors
  - Value proposition positioning
  - Social proof placement
  - Demo vs. widget preference
  
- **Results Analysis**:
  - Track conversion rates per variant
  - Statistical significance calculations
  - Winner determination logic
  - Automated variant selection

**Success Criteria**:
- Framework supports multiple concurrent tests
- Statistical significance properly calculated
- Clear winner identification
- Improved conversion rates from testing
- Easy test creation and management

---

#### 2. Personalized Messaging

**Objective**: Deliver dynamic, personalized content based on user characteristics and behavior.

**Implementation Requirements**:
- **User Segmentation**:
  - Industry-based segmentation
  - Referral source tracking
  - Geographic personalization
  - Behavior-based segmentation
  
- **Dynamic Content**:
  - Industry-specific hero messaging
  - Personalized use cases
  - Relevant case studies
  - Customized CTA messaging
  
- **Personalization Engine**:
  - Real-time content selection
  - Cookie-based user tracking
  - Preference storage
  - A/B test integration

**Success Criteria**:
- Content adapts to user characteristics
- Improved engagement metrics
- Higher conversion rates
- Privacy-compliant personalization

---

#### 3. Interactive Product Tour

**Objective**: Guide new visitors through Askable's key features and capabilities.

**Implementation Requirements**:
- **Tour Library Integration**:
  - Integrate tour library (e.g., Shepherd.js, Intro.js)
  - Create tour step definitions
  - Design tour UI/UX
  - Add skip/next/previous controls
  
- **Tour Content**:
  - Feature highlights
  - Capability demonstrations
  - Use case examples
  - Call-to-action guidance
  
- **Tour Triggers**:
  - First-time visitor detection
  - Manual tour start button
  - Contextual tour suggestions
  - Tour completion tracking

**Success Criteria**:
- Tour is engaging and informative
- Completion rate > 60%
- Improved feature awareness
- Better user onboarding

---

#### 4. Live Chat Integration

**Objective**: Provide real-time support for website visitors with questions.

**Implementation Requirements**:
- **Chat Widget Integration**:
  - Integrate chat service (e.g., Intercom, Drift, custom)
  - Configure chat appearance
  - Set up chat triggers
  - Mobile-responsive chat UI
  
- **Support Team Setup**:
  - Support team training
  - Response time SLAs
  - Chat routing rules
  - Chat history management
  
- **Chat Analytics**:
  - Chat volume tracking
  - Response time metrics
  - Customer satisfaction scores
  - Common question analysis

**Success Criteria**:
- Chat available during business hours
- Average response time < 2 minutes
- High customer satisfaction
- Reduced bounce rate

---

#### 5. Video Content

**Objective**: Enhance engagement with video demonstrations and customer stories.

**Implementation Requirements**:
- **Video Hosting**:
  - Set up video hosting (YouTube, Vimeo, or custom)
  - Video optimization and compression
  - Thumbnail generation
  - Video analytics integration
  
- **Video Content Creation**:
  - Product demo videos
  - Customer success story videos
  - Tutorial and how-to videos
  - Industry-specific videos
  
- **Video Player Components**:
  - Custom video player UI
  - Video playlists
  - Video recommendations
  - Video analytics tracking

**Success Criteria**:
- High video engagement rates
- Videos improve conversion
- Professional video quality
- Mobile-optimized playback

---

## Implementation Notes

- All features should be mobile-responsive
- Maintain accessibility standards (WCAG 2.1 AA)
- Ensure GDPR/CCPA compliance for tracking
- Test across major browsers (Chrome, Firefox, Safari, Edge)
- Monitor performance impact of new features
- Maintain consistent design system and branding

---

**Last Updated:** January 2025  
**Maintained By:** Askable Development Team
