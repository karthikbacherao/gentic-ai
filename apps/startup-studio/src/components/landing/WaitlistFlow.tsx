'use client';

import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import { launchOsIds } from '@/cms/launchos';
import type { LandingCopy } from '@/cms/launchos-landing';
import { techFounderLandingCopy } from '@/cms/launchos-landing';
import type { UseWaitlistFlowResult } from '@/lib/waitlist/useWaitlistFlow';
import { ConfirmationView } from './ConfirmationView';
import { EmailCaptureForm } from './EmailCaptureForm';
import { QualificationForm } from './QualificationForm';

type WaitlistFlowProps = {
  flow: UseWaitlistFlowResult;
  copy?: LandingCopy;
};

export function WaitlistFlow({ flow, copy = techFounderLandingCopy }: WaitlistFlowProps) {
  const {
    isSubmitted,
    formData,
    flowStep,
    loading,
    error,
    submitEmail,
    selectPersona,
    selectStage,
    selectBottleneck,
    setBottleneckOther,
    completeApplication,
  } = flow;

  const showExpandingCard = isSubmitted && flowStep !== 'capture';

  return (
    <Box
      id={launchOsIds.flow.root}
      sx={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Collapse in={flowStep === 'capture'} timeout={320} sx={{ width: '100%' }}>
        {flowStep === 'capture' ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
            <EmailCaptureForm
              onEmailSubmit={submitEmail}
              loading={loading}
              error={error}
              heroCopy={copy.hero}
            />
          </Box>
        ) : null}
      </Collapse>

      <Collapse in={showExpandingCard} timeout={420} sx={{ width: '100%', maxWidth: 640 }}>
        {showExpandingCard ? (
          <Box
            id={launchOsIds.flow.card}
            sx={{
              p: { xs: 2.25, md: 3 },
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'rgba(129, 140, 248, 0.28)',
              bgcolor: 'rgba(15, 23, 42, 0.92)',
              boxShadow: '0 24px 60px rgba(2, 6, 23, 0.55), 0 0 40px rgba(99, 102, 241, 0.16)',
              backdropFilter: 'blur(10px)',
              transition: 'all 320ms ease',
            }}
          >
            {flowStep === 'qualify' ? (
              <QualificationForm
                formData={formData}
                loading={loading}
                error={error}
                copy={copy.waitlist}
                onSelectPersona={selectPersona}
                onSelectStage={selectStage}
                onSelectBottleneck={selectBottleneck}
                onBottleneckOtherChange={setBottleneckOther}
                onSubmit={() => {
                  void completeApplication();
                }}
              />
            ) : null}

            {flowStep === 'confirm' ? (
              <ConfirmationView email={formData.email} copy={copy.waitlist} icp={copy.icp} />
            ) : null}
          </Box>
        ) : null}
      </Collapse>
    </Box>
  );
}
