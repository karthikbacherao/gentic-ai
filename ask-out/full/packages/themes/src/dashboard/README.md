# Dashboard Theme

A comprehensive Material-UI theme designed specifically for modern, professional dashboard applications. This theme provides a cohesive design system with extensive component customizations, responsive sizing options, and support for both light and dark modes.

## Features

### 🎨 **Professional Color Palette**
- **Primary**: Modern blue (#2563eb) for primary actions and branding
- **Secondary**: Neutral slate colors for secondary elements
- **Semantic Colors**: Error (red), Warning (amber), Success (green), Info (blue)
- **Grey Scale**: Full spectrum from 50 to 900 for backgrounds, borders, and text
- **Dark/Light Mode**: Complete color scheme support for both modes

### 📏 **Responsive Sizing System**
Three sizing options that affect spacing, typography, and component dimensions:

- **Dense**: Compact layout for data-heavy dashboards
- **Compact**: Balanced spacing for general use
- **Comfortable**: Spacious layout for better readability

### 🔤 **Typography**
- **Font Family**: Roboto (with fallbacks)
- **Hierarchy**: Clear typographic scale from h1 to overline
- **Responsive**: Font sizes adjust based on sizing option
- **Optimized**: Designed for dashboard readability

### 🎯 **Component Customizations**

#### Core Components
- **Buttons**: Multiple variants with hover effects and state management
- **Cards**: Clean design with subtle shadows and hover effects
- **Forms**: Consistent input styling with focus states
- **Navigation**: AppBar, Drawer, Tabs with professional styling
- **Data Display**: Tables, DataGrid, Chips with status indicators

#### Advanced Components
- **Charts**: MUI X Charts integration with consistent styling
- **DataGrid**: Full-featured data table with sorting, filtering, pagination
- **Dialogs**: Modal dialogs with proper spacing and typography
- **Tooltips**: Contextual information with consistent styling
- **Progress Indicators**: Linear and circular progress with theme colors

#### Interactive Elements
- **Chips**: Status indicators with semantic colors
- **Badges**: Notification counters and status badges
- **Avatars**: User profile images with borders
- **Icons**: Consistent icon button styling
- **Lists**: Navigation and data lists with proper spacing

### 🌙 **Dark Mode Support**
Complete dark mode implementation with:
- Adjusted background colors for better contrast
- Modified text colors for readability
- Updated component colors for consistency
- Preserved accessibility standards

### 🎨 **Customization Options**

#### Theme Variables
```typescript
interface CustomVars {
  sizing?: 'dense' | 'compact' | 'comfortable';
  borderRadius?: number;
  [key: string]: any;
}
```

#### Usage Examples

**Basic Usage:**
```typescript
import { dashboardTheme } from '@your-org/themes';

const theme = dashboardTheme();
```

**With Custom Sizing:**
```typescript
const theme = dashboardTheme({
  customVars: {
    sizing: 'dense',
    borderRadius: 12
  }
});
```

**With Custom Colors:**
```typescript
const theme = dashboardTheme({
  customVars: {
    sizing: 'comfortable',
    borderRadius: 8,
    brandColors: {
      primary: {
        500: '#your-custom-blue',
        600: '#your-custom-dark-blue'
      }
    }
  }
});
```

## Component Examples

### Button Variants
```tsx
<Button variant="contained" color="primary">
  Primary Action
</Button>
<Button variant="outlined" color="secondary">
  Secondary Action
</Button>
<Button variant="text" color="primary">
  Text Button
</Button>
```

### Card Layout
```tsx
<Card>
  <CardHeader
    title="Dashboard Card"
    subheader="Card description"
  />
  <CardContent>
    <Typography variant="body1">
      Card content goes here
    </Typography>
  </CardContent>
</Card>
```

### Data Display
```tsx
<DataGrid
  rows={data}
  columns={columns}
  pageSize={10}
  rowsPerPageOptions={[5, 10, 25]}
  checkboxSelection
  disableSelectionOnClick
/>
```

### Status Indicators
```tsx
<Chip label="Active" color="success" />
<Chip label="Pending" color="warning" />
<Chip label="Error" color="error" />
<Chip label="Info" color="info" />
```

### Navigation
```tsx
<AppBar position="static">
  <Toolbar>
    <Typography variant="h6">
      Dashboard
    </Typography>
  </Toolbar>
</AppBar>
```

## Sizing Guidelines

### Dense Layout
- **Spacing**: 4px base unit
- **Font Size**: 13px base
- **Button Height**: 32px
- **Card Padding**: 12px
- **Table Cell Padding**: 6px × 8px

### Compact Layout
- **Spacing**: 6px base unit
- **Font Size**: 14px base
- **Button Height**: 38px
- **Card Padding**: 16px
- **Table Cell Padding**: 9px × 12px

### Comfortable Layout
- **Spacing**: 8px base unit
- **Font Size**: 16px base
- **Button Height**: 44px
- **Card Padding**: 20px
- **Table Cell Padding**: 12px × 16px

## Best Practices

### 1. **Consistent Sizing**
Use the same sizing option throughout your application for consistency.

### 2. **Color Usage**
- Use primary colors for main actions and branding
- Use secondary colors for supporting elements
- Use semantic colors for status and feedback
- Use grey colors for backgrounds and borders

### 3. **Typography Hierarchy**
- Use h1-h6 for headings with clear hierarchy
- Use body1 for main content
- Use body2 for secondary content
- Use caption for small text
- Use overline for labels

### 4. **Component States**
All components support proper states:
- **Default**: Normal appearance
- **Hover**: Enhanced interaction feedback
- **Active/Focus**: Clear indication of current state
- **Disabled**: Reduced opacity and interaction
- **Error**: Red color indication

### 5. **Accessibility**
- High contrast ratios maintained
- Proper focus indicators
- Screen reader friendly
- Keyboard navigation support

## Integration

### With Next.js
```typescript
// app/layout.tsx
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { dashboardTheme } from '@your-org/themes';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = dashboardTheme();

  return (
    <html lang="en">
      <body>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
```

### With React
```typescript
// App.tsx
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { dashboardTheme } from '@your-org/themes';

function App() {
  const theme = dashboardTheme();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {/* Your app content */}
    </ThemeProvider>
  );
}
```

## Migration from Other Themes

### From Base Theme
```typescript
// Before
import { baseTheme } from '@your-org/themes';
const theme = baseTheme();

// After
import { dashboardTheme } from '@your-org/themes';
const theme = dashboardTheme();
```

### From MUI Default
```typescript
// Before
import { createTheme } from '@mui/material/styles';
const theme = createTheme();

// After
import { dashboardTheme } from '@your-org/themes';
const theme = dashboardTheme();
```

## Performance Considerations

- **Tree Shaking**: Only import the theme you need
- **CSS Variables**: Uses CSS custom properties for better performance
- **Minimal Bundle**: Optimized for production builds
- **Caching**: Theme objects are cached for better performance

## Browser Support

- **Modern Browsers**: Full support
- **CSS Variables**: Required for color scheme switching
- **Grid Layout**: Used for responsive layouts
- **Flexbox**: Used for component layouts

## Contributing

When contributing to the dashboard theme:

1. **Follow the existing patterns** for component customizations
2. **Test with all sizing options** (dense, compact, comfortable)
3. **Verify dark mode support** for new components
4. **Maintain accessibility standards**
5. **Update documentation** for new features

## License

This theme is part of the larger design system and follows the same licensing terms as the main project. 