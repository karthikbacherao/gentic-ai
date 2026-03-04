import type { AgentPromptContext } from './system/types';
import type { RolePromptSections } from './role/types';
import type { IndustryPromptSections } from './industries/types';
import type { ValuePromptSections } from './values/types';
import type { ComplianceSections } from './compliance/types';
import { getCustomerSupportRoleSections } from './role/customer-support';
import { getSalesRoleSections } from './role/sales';
import { getBfsiIndustrySections } from './industries/bfsi/base';
import { getIndianRealEstateIndustrySections } from './industries/indian-real-estate/base';
import { getECommerceIndustrySections } from './industries/e-commerce/base';
import { getTravelAndTourismIndustrySections } from './industries/travel-and-tourism/base';
import { getBfsiBankingSections } from './industries/bfsi/banking';
import { getBfsiFinancialServicesSections } from './industries/bfsi/financial-services';
import { getBfsiWealthManagementSections } from './industries/bfsi/wealth-management';
import { getBfsiInsuranceSections } from './industries/bfsi/insurance';
import { getIndianRealEstateResidentialSections } from './industries/indian-real-estate/residential';
import { getIndianRealEstateCommercialLeasingSections } from './industries/indian-real-estate/commercial-leasing';
import { getIndianRealEstatePropertyManagementSections } from './industries/indian-real-estate/property-management';
import { getECommerceFashionAndApparelSections } from './industries/e-commerce/fashion-and-apparel';
import { getECommerceHighValueElectronicsSections } from './industries/e-commerce/high-value-electronics';
import { getECommerceD2cAndSpecialityGoodsSections } from './industries/e-commerce/d2c-and-speciality-goods';
import { getTravelAndTourismOtasSections } from './industries/travel-and-tourism/otas';
import { getTravelAndTourismHospitalitySections } from './industries/travel-and-tourism/hospitality';
import { getTravelAndTourismAirlinesSections } from './industries/travel-and-tourism/airlines';
import { getSouthIndianValueSections } from './values/south_indian';
import { getNorthIndianValueSections } from './values/north_indian';
import { getChennaiteValueSections } from './values/chennaite';
import { getMumbaikarValueSections } from './values/mumbaikar';
import { getKeraliteValueSections } from './values/keralite';
import { getSoftSpokenValueSections } from './values/soft_spoken';
import { getCompellingNarrativesValueSections } from './values/compelling_narratives';
import { getAggressiveValueSections } from './values/aggressive';
import { getPushyValueSections } from './values/pushy';
import { getHighProfessionalCommunicationValueSections } from './values/high_professional_communication';
import { getCasualYetResultOrientedValueSections } from './values/casual_yet_result_oriented';
import { getProgressOrientedValueSections } from './values/progress_oriented';
import { getProactivityValueSections } from './values/proactivity';
import { getGoalOrientedValueSections } from './values/goal_oriented';
import { getBiasForActionValueSections } from './values/bias_for_action';
import { getFlexibilityValueSections } from './values/flexibility';
import { getCustomerSupportComplianceSections } from './compliance/role/customer-support/base';
import { getSalesComplianceSections } from './compliance/role/sales/base';
import { getBfsiComplianceSections } from './compliance/industry/bfsi/base';
import { getIndianRealEstateComplianceSections } from './compliance/industry/indian-real-estate/base';
import { getECommerceComplianceSections } from './compliance/industry/e-commerce/base';
import { getTravelComplianceSections } from './compliance/industry/travel-and-tourism/base';

export function getRoleSections(
  context: AgentPromptContext,
): RolePromptSections | null {
  switch (context.role) {
    case 'sales':
      return getSalesRoleSections();
    case 'customer_support':
    default:
      return getCustomerSupportRoleSections();
  }
}

export function getIndustrySections(
  context: AgentPromptContext,
): IndustryPromptSections | null {
  if (!context.industry) return null;
  switch (context.industry) {
    case 'bfsi':
      return getBfsiIndustrySections();
    case 'indian_real_estate':
      return getIndianRealEstateIndustrySections();
    case 'e_commerce':
      return getECommerceIndustrySections();
    case 'travel_and_tourism':
      return getTravelAndTourismIndustrySections();
    default:
      return null;
  }
}

export function getCategorySections(
  context: AgentPromptContext,
): IndustryPromptSections | null {
  if (!context.industry || !context.category) return null;
  const cat = context.category;
  switch (context.industry) {
    case 'bfsi':
      if (cat === 'banking') return getBfsiBankingSections();
      if (cat === 'financial_services') return getBfsiFinancialServicesSections();
      if (cat === 'wealth_management') return getBfsiWealthManagementSections();
      if (cat === 'insurance') return getBfsiInsuranceSections();
      return null;
    case 'indian_real_estate':
      if (cat === 'residential') return getIndianRealEstateResidentialSections();
      if (cat === 'commercial_leasing')
        return getIndianRealEstateCommercialLeasingSections();
      if (cat === 'property_management')
        return getIndianRealEstatePropertyManagementSections();
      return null;
    case 'e_commerce':
      if (cat === 'fashion_and_apparel')
        return getECommerceFashionAndApparelSections();
      if (cat === 'high_value_electronics')
        return getECommerceHighValueElectronicsSections();
      if (cat === 'd2c_and_speciality_goods')
        return getECommerceD2cAndSpecialityGoodsSections();
      return null;
    case 'travel_and_tourism':
      if (cat === 'otas') return getTravelAndTourismOtasSections();
      if (cat === 'hospitality') return getTravelAndTourismHospitalitySections();
      if (cat === 'airlines') return getTravelAndTourismAirlinesSections();
      return null;
    default:
      return null;
  }
}

export function getRoleComplianceSections(
  context: AgentPromptContext,
): ComplianceSections | null {
  switch (context.role) {
    case 'sales':
      return getSalesComplianceSections();
    case 'customer_support':
    default:
      return getCustomerSupportComplianceSections();
  }
}

export function getIndustryComplianceSections(
  context: AgentPromptContext,
): ComplianceSections | null {
  if (!context.industry) return null;
  switch (context.industry) {
    case 'bfsi':
      return getBfsiComplianceSections();
    case 'indian_real_estate':
      return getIndianRealEstateComplianceSections();
    case 'e_commerce':
      return getECommerceComplianceSections();
    case 'travel_and_tourism':
      return getTravelComplianceSections();
    default:
      return null;
  }
}

const VALUE_GETTERS: Record<
  string,
  () => ValuePromptSections
> = {
  south_indian: getSouthIndianValueSections,
  north_indian: getNorthIndianValueSections,
  chennaite: getChennaiteValueSections,
  mumbaikar: getMumbaikarValueSections,
  keralite: getKeraliteValueSections,
  soft_spoken: getSoftSpokenValueSections,
  compelling_narratives: getCompellingNarrativesValueSections,
  aggressive: getAggressiveValueSections,
  pushy: getPushyValueSections,
  high_professional_communication: getHighProfessionalCommunicationValueSections,
  casual_yet_result_oriented: getCasualYetResultOrientedValueSections,
  progress_oriented: getProgressOrientedValueSections,
  proactivity: getProactivityValueSections,
  goal_oriented: getGoalOrientedValueSections,
  bias_for_action: getBiasForActionValueSections,
  flexibility: getFlexibilityValueSections,
};

export function getValueSectionsList(
  context: AgentPromptContext,
): ValuePromptSections[] {
  const valueSettings = context.valueSettings ?? [];
  const seen = new Set<string>();
  const result: ValuePromptSections[] = [];
  for (const key of valueSettings) {
    const normalized = String(key).trim().toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    const getter = VALUE_GETTERS[normalized];
    if (getter) {
      seen.add(normalized);
      result.push(getter());
    }
  }
  return result;
}
