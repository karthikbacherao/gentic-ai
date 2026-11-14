import type { FormulationDraft } from '@/lib/hypothesis/artifacts/formulation-schema';

/** Read questionnaire-shaped values from an A1/A2/A3 draft. */
export function formulationAnswersFromDraft(draft: FormulationDraft): Record<string, string> {
  const path = draft.hypothesisPathwayId;
  if (path === 'A1_strategyzer_xyz' || path === 'A4_sequoia_future_back') {
    const m = draft.a1?.masterHypothesis;
    const primary = draft.a1?.variants.find((v) => v.isPrimary) || draft.a1?.variants[0];
    return {
      targetIcp: m?.targetIcp || '',
      triggerEvent: m?.triggerEvent || '',
      statusQuoProblem: m?.statusQuoProblem || '',
      solutionMechanism: m?.solutionMechanism || '',
      pricingAnchor: m?.pricingAnchor || '',
      visitorConversionPercent: String(m?.xyzPrediction.visitorConversionPercent ?? ''),
      minPaidDepositsOrLois: String(m?.xyzPrediction.minPaidDepositsOrLois ?? ''),
      depositAmountUsd: String(m?.xyzPrediction.depositAmountUsd ?? ''),
      primaryHeroHook: primary?.heroHook || '',
      primaryCta: primary?.primaryCta || '',
    };
  }
  if (path === 'A2_yc_hair_on_fire') {
    const a2 = draft.a2;
    return {
      bottleneck: a2?.bottleneck || '',
      statusQuoBaseline: a2?.statusQuoBaseline || '',
      tenXTarget: a2?.tenXTarget || '',
      ahaMoment: a2?.ahaMoment || '',
      speedOrCostMultiple: String(a2?.speedOrCostMultiple ?? 10),
      wedgeFeatureId: a2?.wedgeFeatureId || '',
    };
  }
  if (path === 'A3_hbs_switching') {
    const a3 = draft.a3;
    return {
      push: a3?.push || '',
      pull: a3?.pull || '',
      anxiety: a3?.anxiety || '',
      habit: a3?.habit || '',
      switchingNarrative: a3?.switchingNarrative || '',
      primaryRelieverFeatureId: a3?.primaryRelieverFeatureId || '',
    };
  }
  return {};
}

/** Apply questionnaire answers onto the pathway-specific draft body. */
export function applyFormulationAnswers(
  draft: FormulationDraft,
  answers: Record<string, string>,
): FormulationDraft {
  const path = draft.hypothesisPathwayId;
  const num = (key: string, fallback: number) => {
    const n = Number(answers[key]);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };

  if (path === 'A1_strategyzer_xyz' || path === 'A4_sequoia_future_back') {
    const existing = draft.a1;
    const variants = existing?.variants?.length
      ? existing.variants.map((v, i) =>
          i === 0 || v.isPrimary
            ? {
                ...v,
                heroHook: answers.primaryHeroHook || v.heroHook,
                primaryCta: answers.primaryCta || v.primaryCta,
                isPrimary: true,
              }
            : v,
        )
      : [
          {
            id: 'HYP-VAR-A',
            personaLabel: answers.targetIcp || 'Primary beachhead',
            sourceIcpIds: [] as string[],
            heroHook: answers.primaryHeroHook || '',
            primaryCta: answers.primaryCta || '',
            conversionGate: 'Email + survey + deposit',
            isPrimary: true,
          },
        ];

    return {
      ...draft,
      a1: {
        masterHypothesis: {
          id: existing?.masterHypothesis.id || 'HYP-MASTER-05',
          targetIcp: answers.targetIcp || '',
          triggerEvent: answers.triggerEvent || '',
          statusQuoProblem: answers.statusQuoProblem || '',
          solutionMechanism: answers.solutionMechanism || '',
          pricingAnchor: answers.pricingAnchor || '',
          xyzPrediction: {
            visitorConversionPercent: num('visitorConversionPercent', 12),
            qualifiedLeadDepositPercent:
              existing?.masterHypothesis.xyzPrediction.qualifiedLeadDepositPercent || 20,
            minPaidDepositsOrLois: num('minPaidDepositsOrLois', 5),
            depositAmountUsd: num('depositAmountUsd', 1000),
            narrativeMarkdown: existing?.masterHypothesis.xyzPrediction.narrativeMarkdown,
          },
        },
        variants,
      },
    };
  }

  if (path === 'A2_yc_hair_on_fire') {
    return {
      ...draft,
      a2: {
        bottleneck: answers.bottleneck || '',
        statusQuoBaseline: answers.statusQuoBaseline || '',
        tenXTarget: answers.tenXTarget || '',
        ahaMoment: answers.ahaMoment || '',
        speedOrCostMultiple: Math.max(10, num('speedOrCostMultiple', 10)),
        wedgeFeatureId: answers.wedgeFeatureId || draft.painFeatureMatrix[0]?.featureId || '',
      },
    };
  }

  if (path === 'A3_hbs_switching') {
    return {
      ...draft,
      a3: {
        push: answers.push || '',
        pull: answers.pull || '',
        anxiety: answers.anxiety || '',
        habit: answers.habit || '',
        switchingNarrative: answers.switchingNarrative || '',
        primaryRelieverFeatureId:
          answers.primaryRelieverFeatureId || draft.painFeatureMatrix[0]?.featureId || '',
      },
    };
  }

  return draft;
}
