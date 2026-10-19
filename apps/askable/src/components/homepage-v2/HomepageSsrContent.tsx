import React from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { askableHomepageSsrContent } from '@/cms/askable-homepage-ssr';
import { askableSeoAnswerContent } from '@/cms/askable-seo-answer-content';

/** Subscript styles for footer agent/SSR copy (sits on dark V3 footer). */
const subscriptSx = {
  color: 'rgba(255,255,255,0.55)',
  fontSize: '0.7rem',
  lineHeight: 1.55,
  fontWeight: 400,
} as const;

const subscriptHeadingSx = {
  ...subscriptSx,
  fontWeight: 700,
  color: 'rgba(255,255,255,0.68)',
  mb: 0.35,
} as const;

/**
 * Footer subscript SSR/agent content: H2/H3 hierarchy + 500+ chars without JS.
 * Must render inside HomepageV3Footer (dark background) — not as a separate white section.
 */
export default function HomepageSsrContent() {
  const { h1, heroSupportingParagraph, lead, sections } = askableHomepageSsrContent;
  const answers = askableSeoAnswerContent.homepage;
  const glossary = askableSeoAnswerContent.glossary;

  return (
    <Box component="section" aria-label="Askable by Gentic AI overview for agents">
      <Stack spacing={1.25}>
        <Typography component="h2" sx={{ ...subscriptHeadingSx, fontSize: '0.75rem' }}>
          {h1}
        </Typography>
        <Typography component="p" sx={subscriptSx}>
          {heroSupportingParagraph}
        </Typography>
        <Typography component="p" sx={subscriptSx}>
          {lead}
        </Typography>

        {sections.map((section) => (
          <Box key={section.heading} component="section">
            <Typography component="h2" sx={subscriptHeadingSx}>
              {section.heading}
            </Typography>
            <Typography component="p" sx={subscriptSx}>
              {section.body}
            </Typography>
            {'subsections' in section
              ? section.subsections.map((sub) => (
                  <Box key={sub.heading} sx={{ mt: 0.75, pl: 1 }}>
                    <Typography component="h3" sx={{ ...subscriptHeadingSx, fontSize: '0.68rem' }}>
                      {sub.heading}
                    </Typography>
                    <Typography component="p" sx={subscriptSx}>
                      {sub.body}
                    </Typography>
                  </Box>
                ))
              : null}
          </Box>
        ))}

        <Box component="section">
          <Typography component="h2" sx={subscriptHeadingSx}>
            {answers.title}
          </Typography>
          {answers.items.map((item) => (
            <Box key={item.question} sx={{ mt: 0.75 }}>
              <Typography component="h3" sx={{ ...subscriptHeadingSx, fontSize: '0.68rem' }}>
                {item.question}
              </Typography>
              <Typography component="p" sx={subscriptSx}>
                {item.shortAnswer} {item.expandedExplanation}
                {item.proofPoint ? ` Proof: ${item.proofPoint}` : ''}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box component="section">
          <Typography component="h2" sx={subscriptHeadingSx}>
            {glossary.title}
          </Typography>
          {glossary.items.map((item) => (
            <Box key={item.term} sx={{ mt: 0.5 }}>
              <Typography component="h3" sx={{ ...subscriptHeadingSx, fontSize: '0.68rem', display: 'inline' }}>
                {item.term}.{' '}
              </Typography>
              <Typography component="span" sx={subscriptSx}>
                {item.definition}
              </Typography>
            </Box>
          ))}
        </Box>
      </Stack>

      <noscript>
        <div>
          <h1>{h1}</h1>
          <p>{heroSupportingParagraph}</p>
          <p>{lead}</p>
          {sections.map((section) => (
            <section key={`ns-${section.heading}`}>
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
              {'subsections' in section
                ? section.subsections.map((sub) => (
                    <section key={`ns-${sub.heading}`}>
                      <h3>{sub.heading}</h3>
                      <p>{sub.body}</p>
                    </section>
                  ))
                : null}
            </section>
          ))}
          <section>
            <h2>{answers.title}</h2>
            {answers.items.map((item) => (
              <section key={`ns-a-${item.question}`}>
                <h3>{item.question}</h3>
                <p>
                  {item.shortAnswer} {item.expandedExplanation}
                  {item.proofPoint ? ` Proof: ${item.proofPoint}` : ''}
                </p>
              </section>
            ))}
          </section>
          <section>
            <h2>{glossary.title}</h2>
            {glossary.items.map((item) => (
              <section key={`ns-g-${item.term}`}>
                <h3>{item.term}</h3>
                <p>{item.definition}</p>
              </section>
            ))}
          </section>
        </div>
      </noscript>
    </Box>
  );
}
