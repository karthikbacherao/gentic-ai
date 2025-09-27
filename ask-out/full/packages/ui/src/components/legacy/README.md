# Legacy Components

This folder contains the original components before the migration to the new structured architecture. These components are kept for backward compatibility but are **deprecated**.

## ⚠️ Deprecation Notice

**These components are deprecated and will be removed in a future version.** Please migrate to the new structured components:

### Migration Guide

| Legacy Component | New Component | Location |
|------------------|---------------|----------|
| `agents.jsx` | `Agents` | `data-display/Agents/` |
| `footer.js` | `Footer` | `layout/Footer/` |
| `pricing.js` | `Pricing` | `data-display/Pricing/` |
| `tabs-bar-header.js` | `TabsBar` | `navigation/TabsBar/` |
| `dashboard.js` | Dashboard components | `dashboard/` |
| `toolbar.js` | `Toolbar` | `navigation/Toolbar/` |
| `voice-avatar.jsx` | `VoiceAvatar` | `media/VoiceAvatar/` |
| `contact.js` | `Contact` | `forms/Contact/` |
| `tabs-bar.js` | `TabsBar` | `navigation/TabsBar/` |
| `settingsForm.js` | `Settings` | `forms/Settings/` |
| `ActionButton.tsx` | `Button` | `common/Button/` |
| `Avatar.tsx` | `Avatar` | `media/Avatar/` |
| `ResponsiveMenu.js` | `ResponsiveMenu` | `navigation/ResponsiveMenu/` |
| `DataTable.js` | `DataTable` | `data-display/DataTable/` |
| `chip-array.js` | `ChipArray` | `data-display/ChipArray/` |
| `subscription.js` | `Subscription` | `forms/Subscription/` |
| `agents-list.jsx` | `AgentsList` | `data-display/AgentsList/` |
| `appbar-component.js` | `AppBar` | `navigation/AppBar/` |
| `appbar.js` | `AppBar` | `navigation/AppBar/` |
| `tabs.js` | `Tabs` | `navigation/Tabs/` |
| `LogOutButton.tsx` | `LogOutButton` | `common/LogOutButton/` |
| `InteractiveAvatar.tsx` | `Avatar` | `media/Avatar/` |
| `fav-icon.tsx` | `FavIcon` | `common/FavIcon/` |
| `mega-menu.jsx` | `MegaMenu` | `navigation/MegaMenu/` |
| `policy.js` | `Policy` | `feedback/Policy/` |
| `LinkButton.tsx` | `LinkButton` | `common/LinkButton/` |
| `MenuButtonGroup.js` | `MenuButtonGroup` | `navigation/MenuButtonGroup/` |
| `login.tsx` | `Login` | `forms/Login/` |

## New Component Benefits

The new structured components offer:

- ✅ **TypeScript Support** - Full type definitions
- ✅ **Theme Customization** - 9 built-in themes (common, standard, compact, elevated, minimal, classic, modern, bootstrap, grayscale)
- ✅ **Variant Support** - Multiple visual variants per component
- ✅ **Modular Architecture** - Organized by functionality
- ✅ **Consistent API** - Standardized prop patterns
- ✅ **Better Documentation** - Comprehensive usage examples

## Usage

```typescript
// ❌ Old way (deprecated)
import { ActionButton, Avatar, footer } from '@repo/ui';

// ✅ New way (recommended)
import { Button, Avatar, Footer } from '@repo/ui';

// New components support variants and themes
<Button variant="elevated" theme="modern">
  Click me
</Button>

<Avatar variant="compact" theme="classic" />
```

## Timeline

- **Current**: Legacy components available for backward compatibility
- **Next Release**: Legacy components will show deprecation warnings
- **Future Release**: Legacy components will be removed

Please migrate your code to use the new structured components as soon as possible. 