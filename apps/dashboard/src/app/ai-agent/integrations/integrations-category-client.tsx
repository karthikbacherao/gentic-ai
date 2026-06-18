'use client';

import IntegrationsShellClient from '@/components/operator/IntegrationsShellClient';
import type { IntegrationCategory } from '@/lib/gentic/integrations/categories';

type IntegrationsCategoryClientProps = {
  category: IntegrationCategory;
  defaultVendor?: string;
};

export default function IntegrationsCategoryClient({
  category,
  defaultVendor,
}: IntegrationsCategoryClientProps) {
  return <IntegrationsShellClient category={category} defaultVendor={defaultVendor} />;
}
