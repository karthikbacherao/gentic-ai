import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { visuallyHidden } from '@mui/utils';
import {
  launchOsHomepageSsrContent,
  launchOsSeoAnswerContent,
} from '@/cms/launchos-seo';
import { AGENT_DISCOVERY_PATHS } from '@/lib/seo/site';

const subscriptSx = {
  ...visuallyHidden,
  // Keep semantic text in DOM for crawlers; do not reserve layout space.
} as const;

/**
 * Footer subscript SSR/agent content: hierarchical copy + FAQ/glossary without client JS dependency.
 * Rendered in the initial HTML for crawlers and answer engines — must not create visible blank space.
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
      sx={{
        ...visuallyHidden,
        // Extra containment so long agent copy cannot expand page scroll height.
        position: 'absolute',
        width: '1px',
        height: '1px',
        margin: '-1px',
        padding: 0,
        overflow: 'hidden',
        clip: 'rect(0 0 0 0)',
        clipPath: 'inset(50%)',
        whiteSpace: 'nowrap',
        border: 0,
      }}
    >
      <Stack spacing={1.25}>
        <Typography component="h2" sx={subscriptSx}>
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
            <Typography component="h2" sx={subscriptSx}>
              {section.heading}
            </Typography>
            <Typography component="p" sx={subscriptSx}>
              {section.body}
            </Typography>
            {section.subsections.map((sub) => (
              <Box key={sub.heading}>
                <Typography component="h3" sx={subscriptSx}>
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
          <Typography component="h2" sx={subscriptSx}>
            {answers.title}
          </Typography>
          {answers.items.map((item) => (
            <Box key={item.question}>
              <Typography component="h3" sx={subscriptSx}>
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
          <Typography component="h2" sx={subscriptSx}>
            Frequently asked questions
          </Typography>
          {faq.map((item) => (
            <Box key={item.question}>
              <Typography component="h3" sx={subscriptSx}>
                {item.question}
              </Typography>
              <Typography component="p" sx={subscriptSx}>
                {item.answer}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box component="section">
          <Typography component="h2" sx={subscriptSx}>
            {glossary.title}
          </Typography>
          {glossary.items.map((item) => (
            <Box key={item.term}>
              <Typography component="h3" sx={subscriptSx}>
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
          <Box component="a" href={AGENT_DISCOVERY_PATHS.llmsTxt}>
            llms.txt
          </Box>
          {' · '}
          <Box component="a" href={AGENT_DISCOVERY_PATHS.llmsFullTxt}>
            llms-full.txt
          </Box>
          {' · '}
          <Box component="a" href={AGENT_DISCOVERY_PATHS.sitemap}>
            sitemap.xml
          </Box>
          {' · '}
          <Box component="a" href={AGENT_DISCOVERY_PATHS.agentAllowlist}>
            agent allowlist
          </Box>
        </Typography>
      </Stack>
    </Box>
  );
}
