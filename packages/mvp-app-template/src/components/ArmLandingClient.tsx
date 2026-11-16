'use client';

import { useEffect, useState } from 'react';
import type { ExperimentArm } from '@/lib/config';
import { trackExperimentEvent } from '@/lib/events';

type Props = {
  arm: ExperimentArm;
  ingestUrl: string;
  ingestToken: string;
};

export function ArmLandingClient({ arm, ingestUrl, ingestToken }: Props) {
  const trackOpts = { ingestUrl, ingestToken };
  const [email, setEmail] = useState('');
  const [answers, setAnswers] = useState(['', '', '']);
  const [submitted, setSubmitted] = useState(false);
  const [surveyOpen, setSurveyOpen] = useState(false);

  useEffect(() => {
    void trackExperimentEvent(trackOpts, {
      event: 'page_view',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
    });
  }, [arm, ingestToken, ingestUrl]);

  const onCtaClick = () => {
    void trackExperimentEvent(trackOpts, {
      event: 'cta_click',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
    });
    document.getElementById('waitlist')?.scrollIntoView({ behavior: 'smooth' });
  };

  const onEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void trackExperimentEvent(trackOpts, {
      event: 'email_submit',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
      metadata: { emailDomain: email.split('@')[1] || 'unknown' },
    });
    setSubmitted(true);
    setSurveyOpen(true);
    void trackExperimentEvent(trackOpts, {
      event: 'survey_start',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
    });
  };

  const onSurveySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void trackExperimentEvent(trackOpts, {
      event: 'survey_complete',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
      metadata: {
        q1Len: answers[0].length,
        q2Len: answers[1].length,
        q3Len: answers[2].length,
      },
    });
    alert('Thanks — your concierge beta responses were recorded (measurement only).');
  };

  const questions = arm.copy.surveyQuestions;

  return (
    <>
      <button type="button" className="primary" onClick={onCtaClick}>
        {arm.copy.ctaLabel}
      </button>

      <section id="waitlist" className="card" style={{ marginTop: '2rem' }}>
        <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Beta waitlist</h2>
        <p className="disclosure">{arm.copy.waitlistFraming}</p>
        <form onSubmit={onEmailSubmit}>
          <label htmlFor="email">Work email</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitted}
          />
          <button type="submit" className="primary" disabled={submitted}>
            {submitted ? 'On the waitlist' : 'Join waitlist'}
          </button>
        </form>
      </section>

      {surveyOpen && (
        <section className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>3 quick questions</h2>
          <form onSubmit={onSurveySubmit}>
            {questions.map((q, i) => (
              <div key={q}>
                <label htmlFor={`q${i}`}>{q}</label>
                <textarea
                  id={`q${i}`}
                  required
                  rows={2}
                  value={answers[i]}
                  onChange={(e) => {
                    const next = [...answers];
                    next[i] = e.target.value;
                    setAnswers(next);
                  }}
                />
              </div>
            ))}
            <button type="submit" className="primary">
              Submit responses
            </button>
          </form>
        </section>
      )}

      <section className="card">
        <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>FAQ</h2>
        <dl className="faq">
          {arm.copy.faqAeo.map((item) => (
            <div key={item.q}>
              <dt>{item.q}</dt>
              <dd>{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}