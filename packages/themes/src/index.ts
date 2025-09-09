// Main themes package exports
export * from './common';
export * from './mui';
export * from './bootstrap';
export * from './modern';
export * from './classic';
export * from './grayscale';
export * from './dashboard';

// Re-export commonly used themes for convenience
export { baseTheme, AppTheme } from './common';
export { muiTheme, muiDefaultTheme } from './mui';
export { bootstrapTheme } from './bootstrap';
export { classicTheme } from './classic';
export { grayscaleTheme } from './grayscale'; 
export { gradientModernTheme } from './modern';
export { dashboardTheme } from './dashboard';