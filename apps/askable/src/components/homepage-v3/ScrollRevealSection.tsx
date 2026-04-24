'use client';

import React from 'react';
import { Box } from '@mui/material';
import { motion, useInView } from 'framer-motion';

export type ScrollRevealSectionProps = {
  children: React.ReactNode;
  /** Portion of element visible before triggering (0–1) */
  amount?: number | 'some' | 'all';
  className?: string;
};

/**
 * Scroll-driven reveal (once) for marketing sections — opacity + translateY.
 */
export default function ScrollRevealSection({ children, amount = 0.2, className }: ScrollRevealSectionProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount });

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 44 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 44 }}
      transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
      style={{ width: '100%' }}
    >
      <Box sx={{ width: '100%' }}>{children}</Box>
    </motion.div>
  );
}
