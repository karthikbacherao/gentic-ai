'use client';

import { ExplainerIkigai } from './ExplainerIkigai';
import { ExplainerMatrix2x2 } from './ExplainerMatrix2x2';
import { ExplainerMomTestRules } from './ExplainerMomTestRules';
import { ExplainerProcessSteps } from './ExplainerProcessSteps';
import { ExplainerRadar } from './ExplainerRadar';

export type ExplainerVisualProps = {
  id: string;
  type:
    | 'matrix_2x2'
    | 'radar_5'
    | 'ikigai'
    | 'flow_horizontal'
    | 'process_steps'
    | 'mom_test_rules'
    | 'none';
  ariaLabel: string;
  caption?: string;
  highlightQuadrantId?: string;
  values?: number[];
  quadrants?: Array<{ id: string; title: string; blurb?: string }>;
  steps?: Array<{ id: string; title: string; blurb?: string }>;
  rules?: Array<{ id: string; title: string; blurb: string }>;
  xLabel?: string;
  yLabel?: string;
};

export function ExplainerVisual(props: ExplainerVisualProps) {
  if (props.type === 'none') return null;
  if (props.type === 'matrix_2x2') {
    return (
      <ExplainerMatrix2x2
        id={props.id}
        ariaLabel={props.ariaLabel}
        caption={props.caption}
        highlightQuadrantId={props.highlightQuadrantId}
        quadrants={props.quadrants}
        xLabel={props.xLabel}
        yLabel={props.yLabel}
      />
    );
  }
  if (props.type === 'radar_5') {
    return (
      <ExplainerRadar
        id={props.id}
        ariaLabel={props.ariaLabel}
        caption={props.caption}
        values={props.values}
      />
    );
  }
  if (props.type === 'ikigai') {
    return <ExplainerIkigai id={props.id} ariaLabel={props.ariaLabel} caption={props.caption} />;
  }
  if (props.type === 'process_steps') {
    return (
      <ExplainerProcessSteps
        id={props.id}
        ariaLabel={props.ariaLabel}
        caption={props.caption}
        steps={props.steps}
      />
    );
  }
  if (props.type === 'mom_test_rules') {
    return (
      <ExplainerMomTestRules
        id={props.id}
        ariaLabel={props.ariaLabel}
        caption={props.caption}
        rules={props.rules}
      />
    );
  }
  // flow_horizontal — use process steps as a readable substitute
  return (
    <ExplainerProcessSteps
      id={props.id}
      ariaLabel={props.ariaLabel}
      caption={props.caption}
      steps={props.steps}
    />
  );
}
