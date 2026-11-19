import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  launchOsHomepageSsrContent,
  launchOsSeoAnswerContent,
} from '@/cms/launchos-seo';
import { AGENT_DISCOVERY_PATHS } from '@/lib/seo/site';

const subscriptSx = {
  color: 'rgba(148, 163, 184, 0.72)',
  fontSize: '0.7rem',
  lineHeight: 1.55,
  fontWeight: 400,
} as const;

const subscriptHeadingSx = {
  ...subscriptSx,
  fontWeight: 700,
  color: 'rgba(203, 213, 225, 0.88)',
  mb: 0.35,
} as const;

/**
 * Footer subscript SSR/agent content: hierarchical copy + FAQ/glossary without client JS dependency.
 * Rendered in the initial HTML for crawlers and answer engines.
 */
export function LandingSsrContent() {
  const { h1, heroSupportingParagraph, lead, sections } = launchOsHomepageSsrContent;
  const answers = launchOsSeoAnswerContent.homepage;
  const glossary = launchOsSeoAnswerContent.glossary;
  const faq = launchOsSeoAnswerContent.faq;

  return (
    <Box
      component="section"
      aria-label="LaunchOS by Gentic AI overview for agents"
      // Keep AEO/agent copy in the HTML for crawlers; hide from human landing UI.
      sx={{
        position: 'absolute',
        width: 1,
        height: 1,
        padding: 0,
        margin: -1,
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0,
      }}
    >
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
            {section.subsections.map((sub) => (
              <Box key={sub.heading} sx={{ mt: 0.75, pl: 1 }}>
                <Typography component="h3" sx={{ ...subscriptHeadingSx, fontSize: '0.68rem' }}>
                  {sub.heading}
                </Typography>
                <Typography component="p" sx={subscriptSx}>
                  {sub.body}
                </Typography>
              </Box>
            ))}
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
            Frequently asked questions
          </Typography>
          {faq.map((item) => (
            <Box key={item.question} sx={{ mt: 0.75 }}>
              <Typography component="h3" sx={{ ...subscriptHeadingSx, fontSize: '0.68rem' }}>
                {item.question}
              </Typography>
              <Typography component="p" sx={subscriptSx}>
                {item.answer}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box component="section">
          <Typography component="h2" sx={subscriptHeadingSx}>
            {glossary.title}
          </Typography>
          {glossary.items.map((item) => (
            <Box key={item.term} sx={{ mt: 0.75 }}>
              <Typography component="h3" sx={{ ...subscriptHeadingSx, fontSize: '0.68rem' }}>
                {item.term}
              </Typography>
              <Typography component="p" sx={subscriptSx}>
                {item.definition}
              </Typography>
            </Box>
          ))}
        </Box>

        <Typography component="p" sx={subscriptSx}>
          Machine-readable maps:{' '}
          <Box component="a" href={AGENT_DISCOVERY_PATHS.llmsTxt} sx={{ color: 'inherit' }}>
            llms.txt
          </Box>
          {' · '}
          <Box component="a" href={AGENT_DISCOVERY_PATHS.llmsFullTxt} sx={{ color: 'inherit' }}>
            llms-full.txt
          </Box>
          {' · '}
          <Box component="a" href={AGENT_DISCOVERY_PATHS.sitemap} sx={{ color: 'inherit' }}>
            sitemap.xml
          </Box>
          {' · '}
          <Box component="a" href={AGENT_DISCOVERY_PATHS.agentAllowlist} sx={{ color: 'inherit' }}>
            agent allowlist
          </Box>
        </Typography>
      </Stack>
    </Box>
  );
}
