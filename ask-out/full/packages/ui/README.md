# UI Components Package

This package contains all reusable UI components for the monorepo, organized into logical categories with comprehensive theme support and full TypeScript definitions.

## 🎯 Component Overview

**22 Structured Components** organized into 7 categories with **9 theme variants** each:

- ✅ **Full TypeScript Support** - Complete type definitions
- ✅ **Theme Customization** - 9 built-in themes per component
- ✅ **Variant Support** - Multiple visual variants
- ✅ **Modular Architecture** - Organized by functionality
- ✅ **Consistent API** - Standardized prop patterns
- ✅ **Backward Compatibility** - Legacy components preserved

## 📁 Component Structure

### `/layout`
Layout components that define the overall structure of pages and applications.

- **Footer** - Page footer with variants (classic, transparent, modern)
  - Supports different themes and customization options
  - Configurable legal links and social media links

### `/common`
Common UI components used across multiple applications.

- **Button** - Enhanced button component with loading states and variants
  - Variants: contained, outlined, text, ghost
  - Loading states with spinner
  - Theme-aware styling
- **FavIcon** - Custom Earth icon with gradient and theme support
  - Configurable size and colors
  - Multiple theme variants

### `/media`
Media-related components for displaying images, avatars, and other media content.

- **Avatar** - User avatar component with status indicators
  - Variants: circular, rounded, square
  - Sizes: small, medium, large, xlarge
  - Status indicators: online, offline, away, busy
- **VoiceAvatar** - AI voice assistant with speech recognition
  - Speech-to-text and text-to-speech
  - Multiple variants: standard, compact, elevated, minimal
  - Customizable UI elements

### `/navigation`
Navigation components for menus, breadcrumbs, and navigation elements.

- **AppBar** - Complete navigation bar with menu support
  - Responsive design with mobile drawer
  - Theme customization and variants
- **Tabs** - Navigation tabs with link support
  - Multiple variants and theme support
  - Integration with Next.js routing
- **ResponsiveMenu** - Side navigation with drawer support
  - Mobile-first responsive design
  - Customizable menu items
- **Toolbar** - Button toolbar with dropdown menus
  - Flexible button configuration
  - Theme-aware styling
- **TabsBar** - Tab navigation with header variant
  - Standard and header variants
  - Responsive breakpoints
- **MegaMenu** - Large dropdown menu with grid layout
  - Rich content display
  - Auto-close functionality
- **MenuButtonGroup** - Horizontal button group for mobile navigation
  - Mobile-only display option
  - Scrollable button list

### `/forms`
Form components for data input and user interaction.

- **Login** - Complete login form with social providers
  - Social login integration
  - Form validation and error handling
  - Multiple theme variants
- **Contact** - Contact page with multiple contact methods
  - Contact form with validation
  - Multiple contact options
  - Theme customization
- **Subscription** - Subscription management with Stripe integration
  - Stripe checkout integration
  - Subscription status display
  - Payment method management
- **Settings** - Settings form with validation and auto-save
  - Form validation
  - Auto-save functionality
  - Multiple sections support

### `/data-display`
Components for displaying data in various formats.

- **DataTable** - Enhanced DataGrid with editing and filtering
  - Advanced filtering and sorting
  - Inline editing capabilities
  - Customizable columns
- **ChipArray** - Chip display component
  - Multiple chip variants
  - Customizable colors and sizes
  - Interactive chips
- **Pricing** - Complete pricing page with tiers and features
  - Multiple pricing tiers
  - Feature comparison
  - Call-to-action buttons
- **Agents** - Agent management with member chips and actions
  - Member display with chips
  - Action buttons
  - Status indicators
- **AgentsList** - Grid layout for displaying agent lists
  - Responsive grid layout
  - Customizable breakpoints
  - Flexible agent components

### `/feedback`
Components for providing user feedback and status information.

- **Policy** - Policy page component with customizable styling
  - Multiple container sizes
  - Theme customization
  - Whitespace preservation

## 🎨 Theme System

Each component supports **9 comprehensive themes**:

| Theme | Description | Use Case |
|-------|-------------|----------|
| **common** | Base styles shared across all themes | Default fallback |
| **standard** | Balanced design with good contrast | General applications |
| **compact** | Space-efficient design | Data-dense interfaces |
| **elevated** | Premium design with shadows | Marketing sites |
| **minimal** | Clean, minimal design | Modern applications |
| **classic** | Traditional Material Design | Enterprise applications |
| **modern** | Contemporary design | Modern web apps |
| **bootstrap** | Bootstrap-inspired styling | Bootstrap migrations |
| **grayscale** | Monochromatic design | Print-friendly interfaces |

## 🏗️ Component Architecture

Each component follows a standardized structure:

```
ComponentName/
├── ComponentName.tsx          # Main component file
├── index.ts                   # Exports
└── customizations/
    └── index.ts               # Theme customizations
```

### Component Features

- **TypeScript Support**: Full type definitions with interfaces
- **Theme Customizations**: Theme-specific styling for each component
- **Variants**: Multiple visual variants for different use cases
- **Props Interface**: Well-documented props with JSDoc comments
- **Default Props**: Sensible defaults for all components
- **Error Handling**: Comprehensive error states and validation

## 🚀 Usage Examples

### VoiceAvatar Component

```typescript
import { VoiceAvatar } from '@repo/ui';

<VoiceAvatar 
  variant="elevated"
  title="🎙️ AI Assistant"
  showTranscript={true}
  showResponse={true}
  onListeningStart={() => console.log('Started listening')}
  onResponseReceived={(response) => console.log('Response:', response)}
/>
```

### MegaMenu Component

```typescript
import { MegaMenu } from '@repo/ui';

const menuData = {
  title: "Products",
  description: "Explore our product offerings",
  items: [
    {
      title: "Analytics",
      description: "Advanced analytics platform",
      url: "/analytics",
      bgcolor: "#1976d2",
      color: "#fff"
    }
  ]
};

<MegaMenu 
  variant="modern"
  menu={menuData}
  onMenuClose={handleClose}
  showDividers={true}
  autoClose={true}
/>
```

### DataTable Component

```typescript
import { DataTable } from '@repo/ui';

<DataTable 
  variant="elevated"
  data={tableData}
  columns={columns}
  showToolbar={true}
  showPagination={true}
  editable={true}
  onRowUpdate={handleRowUpdate}
  theme="modern"
/>
```

### Pricing Component

```typescript
import { Pricing } from '@repo/ui';

<Pricing 
  variant="elevated"
  plans={pricingPlans}
  showComparison={true}
  showAnnualToggle={true}
  onPlanSelect={handlePlanSelect}
  theme="modern"
/>
```

### Button Component

```typescript
import { Button } from '@repo/ui';

// Standard button
<Button variant="contained" color="primary">
  Click Me
</Button>

// Loading button
<Button 
  variant="outlined" 
  loading={true} 
  loadingText="Processing..."
  onClickHandler={async () => {
    // Async operation
  }}
/>

// Ghost button
<Button variant="ghost" rounded={true}>
  Ghost Button
</Button>
```

### Avatar Component

```typescript
import { Avatar } from '@repo/ui';

// Basic avatar
<Avatar src="/user-image.jpg" alt="User" />

// Avatar with status
<Avatar 
  src="/user-image.jpg" 
  showStatus={true} 
  status="online"
  size="large"
/>

// Avatar with border
<Avatar 
  bordered={true} 
  borderColor="#1976d2"
  variant="rounded"
/>
```

## 🎨 Theme Customization

Components automatically adapt to the current theme. You can also override styles using the `sx` prop:

```typescript
<Button 
  variant="elevated"
  theme="modern"
  sx={{ 
    backgroundColor: 'custom.primary',
    borderRadius: '12px'
  }}
>
  Custom Styled Button
</Button>
```

## 📦 Installation & Import

```bash
# Install the package
npm install @repo/ui

# Import components
import { 
  Button, 
  Avatar, 
  VoiceAvatar,
  AppBar, 
  Tabs, 
  ResponsiveMenu,
  Toolbar,
  TabsBar,
  MegaMenu,
  MenuButtonGroup,
  DataTable, 
  ChipArray,
  Pricing,
  Agents,
  AgentsList,
  Login,
  Contact,
  Subscription,
  Settings,
  Policy,
  Footer,
  FavIcon
} from '@repo/ui';
```

## 🔄 Migration from Legacy Components

Legacy components are preserved in `/legacy` folder for backward compatibility:

```typescript
// Legacy (still supported but deprecated)
import { ActionButton, Avatar, footer } from '@repo/ui';

// New structured approach (recommended)
import { Button, Avatar, Footer } from '@repo/ui';
```

### Migration Guide

| Legacy Component | New Component | Location |
|------------------|---------------|----------|
| `ActionButton` | `Button` | `common/Button/` |
| `Avatar` | `Avatar` | `media/Avatar/` |
| `footer` | `Footer` | `layout/Footer/` |
| `pricing` | `Pricing` | `data-display/Pricing/` |
| `contact` | `Contact` | `forms/Contact/` |
| `login` | `Login` | `forms/Login/` |
| `DataTable` | `DataTable` | `data-display/DataTable/` |

## 🛠️ Adding New Components

1. Create a new directory in the appropriate category
2. Create the main component file with TypeScript interface
3. Create customizations for theme support (9 themes)
4. Add exports to the category index file
5. Update the main index file
6. Add documentation and examples
7. Test with different themes and variants

## 📋 Dependencies

This package depends on:
- `@mui/material` - Core Material-UI components
- `@mui/icons-material` - Material-UI icons
- `@emotion/react` - CSS-in-JS styling
- `@emotion/styled` - Styled components
- `react` - React library
- `next` - Next.js framework (for Link component)
- `ai` - AI chat integration (for VoiceAvatar)
- `react-speech-recognition` - Speech recognition (for VoiceAvatar)

## 🎯 Component Status

- **✅ 22 Components** - Fully migrated and structured
- **✅ 9 Themes** - Complete theme support for each component
- **✅ TypeScript** - Full type definitions
- **✅ Documentation** - Comprehensive examples and guides
- **✅ Backward Compatibility** - Legacy components preserved
- **✅ Testing Ready** - Components ready for production use

## 🚀 Next Steps

1. **Update Applications** - Migrate from legacy to new components
2. **Theme Integration** - Integrate with your app's theme system
3. **Customization** - Extend themes for your brand
4. **Documentation** - Add component-specific documentation
5. **Testing** - Add comprehensive tests for all components 