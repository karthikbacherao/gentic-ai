# Themes Package

This package contains all theme definitions and shared theme components for the monorepo. The themes are organized into logical categories for easy maintenance and usage.

## Structure

The themes are organized into the following directories:

### `/common`
- Base theme configuration (`theme.js`)
- Theme components (`AppTheme`, `ColorModeSelect`, `ColorModeIconDropdown`)
- Theme primitives (`themePrimitives.ts`) - Color schemes, typography, shadows, shape
- Component customizations (`customizations/` directory)
  - `inputs.tsx` - Input component customizations
  - `dataDisplay.tsx` - Data display component customizations
  - `feedback.tsx` - Feedback component customizations
  - `navigation.tsx` - Navigation component customizations
  - `surfaces.ts` - Surface component customizations

### `/mui`
- Material-UI specific themes
- `muiTheme` - Custom MUI theme with violet accent and Roboto font
- `muiDefaultTheme` - Standard MUI theme

### `/bootstrap`
- Bootstrap-inspired themes
- `bootstrapTheme` - Bootstrap-like color scheme and styling with Roboto font

### `/modern`
- Modern design themes
- `transparentTheme` - Transparent/glass morphism theme
- `whiteAppbarTheme` - White app bar theme

### `/classic`
- Traditional design themes
- `classicTheme` - Classic Material Design theme with blue/red color scheme

### `/grayscale`
- Monochromatic themes
- `grayscaleTheme` - Grayscale color scheme with monochromatic design, optimized for dashboard applications

## Usage

### Import specific themes

```typescript
import { muiTheme, bootstrapTheme, classicTheme, grayscaleTheme } from '@repo/themes';
```

### Import theme categories

```typescript
import { muiTheme } from '@repo/themes/mui';
import { bootstrapTheme } from '@repo/themes/bootstrap';
import { AppTheme } from '@repo/themes/common';
import { transparentTheme } from '@repo/themes/modern';
```

### Use AppTheme component

```typescript
import { AppTheme } from '@repo/themes/common';

function App() {
  return (
    <AppTheme>
      <YourApp />
    </AppTheme>
  );
}
```

### Use theme primitives

```typescript
import { colorSchemes, typography, shadows, shape } from '@repo/themes/common';
```

### Use color mode components

```typescript
import { ColorModeSelect, ColorModeIconDropdown } from '@repo/themes/common';

function Header() {
  return (
    <header>
      <ColorModeIconDropdown />
      <ColorModeSelect />
    </header>
  );
}
```

## Theme Customization

Each theme can be customized by extending the base theme or creating new themes in the appropriate directory. The shared theme components in `/common` provide a foundation for consistent theming across the application.

### Creating a Custom Theme

```typescript
import { createTheme } from '@mui/material/styles';

const customTheme = createTheme({
  palette: {
    primary: {
      main: '#your-color',
    },
    // ... other palette options
  },
  // ... other theme options
});

export default customTheme;
```

### Using Theme Primitives

The `themePrimitives.ts` file contains reusable design tokens:

```typescript
import { brand, gray, green, orange, red, getDesignTokens } from '@repo/themes/common';

// Use predefined color palettes
const theme = createTheme({
  palette: {
    primary: brand,
    grey: gray,
  },
});

// Get design tokens for light/dark mode
const lightTokens = getDesignTokens('light');
const darkTokens = getDesignTokens('dark');
```

## Component Customizations

The `customizations/` directory contains MUI component overrides for consistent styling:

- **Inputs**: Text fields, buttons, selects, etc.
- **Data Display**: Tables, cards, lists, etc.
- **Feedback**: Alerts, progress indicators, etc.
- **Navigation**: App bars, menus, breadcrumbs, etc.
- **Surfaces**: Papers, dividers, etc.

## Package Exports

The package provides the following export paths:

```json
{
  "exports": {
    ".": "./src/index.ts",
    "./common": "./src/common/index.ts",
    "./mui": "./src/mui/index.ts",
    "./bootstrap": "./src/bootstrap/index.ts",
    "./modern": "./src/modern/index.ts",
    "./classic": "./src/classic/index.ts",
    "./grayscale": "./src/grayscale/index.ts"
  }
}
```

## Adding New Themes

1. Create a new theme file in the appropriate directory
2. Export it from the directory's `index.ts` file
3. Add it to the main `index.ts` file if needed
4. Update this README with documentation

## Migration Notes

- The dashboard app theme has been migrated to use the `grayscaleTheme` from this package
- The grayscale theme has been updated to include all dashboard-specific customizations
- Apps should now import themes from `@repo/themes` instead of maintaining local theme files

## Dependencies

This package depends on:
- `@mui/material` - Core Material-UI components
- `@mui/icons-material` - Material-UI icons
- `@emotion/react` - CSS-in-JS styling
- `@emotion/styled` - Styled components
- `next` - Next.js framework
- `react` - React library

## Development

```bash
# Install dependencies
npm install

# Build themes
npm run int-build

# Development mode with watch
npm run dev

# Lint code
npm run lint

# Generate new component
npm run generate:component
``` 