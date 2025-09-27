'use client';
import { createTheme } from '@mui/material/styles';
import { colorSchemes, typography, shadows, shape } from './themePrimitives';
import { inputsCustomizations } from './customizations/inputs';
import { dataDisplayCustomizations } from './customizations/dataDisplay';
import { feedbackCustomizations } from './customizations/feedback';
import { navigationCustomizations } from './customizations/navigation';
import { surfacesCustomizations } from './customizations/surfaces';
import { chartsCustomizations } from '../../../ui/src/components/dashboard/theme/customizations/charts';
import { dataGridCustomizations } from '../../../ui/src/components/dashboard/theme/customizations/dataGrid';
import { treeViewCustomizations } from '../../../ui/src/components/dashboard/theme/customizations/treeView';
import { datePickersCustomizations } from '../../../ui/src/components/dashboard/theme/customizations/datePickers';

/**
 * Creates the base theme with all common customizations and primitives.
 * This theme should be extended by all other themes.
 */
export function createBaseTheme(options: any = {}) {
  return createTheme({
    cssVariables: {
      colorSchemeSelector: 'data-mui-color-scheme',
      cssVarPrefix: 'template',
    },
    colorSchemes,
    typography,
    shadows,
    shape,
    components: {
      ...inputsCustomizations,
      ...dataDisplayCustomizations,
      ...feedbackCustomizations,
      ...navigationCustomizations,
      ...surfacesCustomizations,
      ...chartsCustomizations,
      ...dataGridCustomizations,
      ...treeViewCustomizations,
      ...datePickersCustomizations,
      ...(options.components || {}),
    },
    ...options,
  });
}

// Optionally, export a default base theme instance for convenience
export const baseTheme = createBaseTheme();
export default baseTheme;

