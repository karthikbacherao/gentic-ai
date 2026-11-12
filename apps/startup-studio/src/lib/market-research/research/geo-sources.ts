import type { PrimaryMarketRegion } from '@/lib/market/primary-market-region';
import { PRIMARY_MARKET_REGION_LABELS } from '@/lib/market/primary-market-region';

export type GeoSourcePack = {
  id: string;
  region: PrimaryMarketRegion;
  label: string;
  geographyInclude: string[];
  quantPreferredSources: string[];
  qualPreferredSources: string[];
};

const PACKS: Record<PrimaryMarketRegion, GeoSourcePack> = {
  IN: {
    id: 'in_msme_v1',
    region: 'IN',
    label: PRIMARY_MARKET_REGION_LABELS.IN,
    geographyInclude: ['India'],
    quantPreferredSources: [
      'Ministry of Corporate Affairs (MCA)',
      'MoSPI / ASI',
      'RBI',
      'DPIIT MSME',
      'NASSCOM public reports',
      'Statista (India filters)',
    ],
    qualPreferredSources: [
      'NASSCOM',
      'McKinsey India',
      'Gartner (category trends only)',
      'Forrester (category trends only)',
    ],
  },
  US: {
    id: 'us_census_v1',
    region: 'US',
    label: PRIMARY_MARKET_REGION_LABELS.US,
    geographyInclude: ['United States'],
    quantPreferredSources: [
      'U.S. Census Bureau (CBP / NAICS)',
      'Bureau of Labor Statistics',
      'SEC EDGAR',
      'FRED',
      'IBISWorld / Statista summaries',
    ],
    qualPreferredSources: [
      'Gartner',
      'Forrester',
      'IDC',
      'a16z / Bessemer public notes',
    ],
  },
  EU: {
    id: 'eu_eurostat_v1',
    region: 'EU',
    label: PRIMARY_MARKET_REGION_LABELS.EU,
    geographyInclude: ['European Union'],
    quantPreferredSources: ['Eurostat', 'EC public datasets', 'OECD', 'national statistical offices'],
    qualPreferredSources: ['EC reports', 'McKinsey', 'Gartner (category trends only)'],
  },
  UK: {
    id: 'uk_companies_house_v1',
    region: 'UK',
    label: PRIMARY_MARKET_REGION_LABELS.UK,
    geographyInclude: ['United Kingdom'],
    quantPreferredSources: ['Companies House', 'ONS', 'OECD', 'Statista (UK filters)'],
    qualPreferredSources: ['UK gov reports', 'Gartner (category trends only)', 'Forrester'],
  },
  GLOBAL: {
    id: 'global_oecd_v1',
    region: 'GLOBAL',
    label: PRIMARY_MARKET_REGION_LABELS.GLOBAL,
    geographyInclude: ['Global'],
    quantPreferredSources: ['OECD', 'World Bank', 'UNCTAD', 'Statista'],
    qualPreferredSources: ['McKinsey Global Institute', 'Gartner', 'Forrester', 'IDC'],
  },
  OTHER: {
    id: 'other_oecd_v1',
    region: 'OTHER',
    label: PRIMARY_MARKET_REGION_LABELS.OTHER,
    geographyInclude: ['Primary market (founder-specified)'],
    quantPreferredSources: ['OECD', 'World Bank', 'national statistical office', 'Statista'],
    qualPreferredSources: ['Regional analyst notes', 'Gartner (category trends only)'],
  },
};

export function resolveGeoSourcePack(region: PrimaryMarketRegion | undefined): GeoSourcePack {
  return PACKS[region || 'GLOBAL'];
}
