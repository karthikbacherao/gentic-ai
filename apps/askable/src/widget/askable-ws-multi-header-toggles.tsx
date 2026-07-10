/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';
import { askableWsMultiWidgetCms } from '@/cms/askable-ws-multi-widget';
import type { AskableWsMultiInteractionMode, AskableWsMultiLayout } from './askable-ws-multi.types';
import {
  ChatLayoutIcon,
  PanelLayoutIcon,
  TextModeIcon,
  VoiceModeIcon,
} from './askable-ws-multi-icons';

type IconToggleOption<T extends string> = {
  id: T;
  label: string;
  icon: React.ReactNode;
};

type SwapToggleButtonProps<T extends string> = {
  label: string;
  value: T;
  options: [IconToggleOption<T>, IconToggleOption<T>];
  disabled?: boolean;
  onChange: (value: T) => void;
};

function SwapToggleButton<T extends string>({
  label,
  value,
  options,
  disabled = false,
  onChange,
}: SwapToggleButtonProps<T>) {
  const target = options.find((option) => option.id !== value) || options[0];
  return (
    <div className="toggle-group" role="group" aria-label={label}>
      <button
        type="button"
        className="icon-toggle"
        onClick={() => onChange(target.id)}
        disabled={disabled}
        aria-label={target.label}
        title={target.label}
      >
        {target.icon}
      </button>
    </div>
  );
}

type AskableWsMultiHeaderTogglesProps = {
  interactionMode: AskableWsMultiInteractionMode;
  layout: AskableWsMultiLayout;
  bootstrapping?: boolean;
  enableModeToggle?: boolean;
  enableLayoutToggle?: boolean;
  onInteractionModeChange: (mode: AskableWsMultiInteractionMode) => void;
  onLayoutChange: (layout: AskableWsMultiLayout) => void;
};

export function AskableWsMultiHeaderToggles({
  interactionMode,
  layout,
  bootstrapping = false,
  enableModeToggle = true,
  enableLayoutToggle = true,
  onInteractionModeChange,
  onLayoutChange,
}: AskableWsMultiHeaderTogglesProps) {
  const labels = askableWsMultiWidgetCms.labels;

  return (
    <>
      {enableModeToggle ? (
        <SwapToggleButton
          label="Interaction mode"
          value={interactionMode}
          disabled={bootstrapping}
          onChange={onInteractionModeChange}
          options={[
            { id: 'text', label: labels.textMode, icon: <TextModeIcon className="header-toggle-icon" /> },
            { id: 'voice', label: labels.voiceMode, icon: <VoiceModeIcon className="header-toggle-icon" /> },
          ]}
        />
      ) : null}
      {enableLayoutToggle ? (
        <SwapToggleButton
          label="Layout"
          value={layout}
          onChange={onLayoutChange}
          options={[
            { id: 'panel', label: labels.panelLayout, icon: <PanelLayoutIcon className="header-toggle-icon" /> },
            { id: 'chat', label: labels.chatLayout, icon: <ChatLayoutIcon className="header-toggle-icon" /> },
          ]}
        />
      ) : null}
    </>
  );
}
