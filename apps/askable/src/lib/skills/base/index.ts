import type { SkillDefinition } from '@/lib/skills/types';
import { activityQuerySkill } from '@/lib/skills/base/system/activityQuery.skill';
import { salesLeadEnrichmentSkill } from '@/lib/skills/base/role/salesLeadEnrichment.skill';
import { crmReadContactsSkill } from '@/lib/skills/base/tool/crmReadContacts.skill';
import { crmUpdateContactSkill } from '@/lib/skills/base/tool/crmUpdateContact.skill';
import { sendCollectedDataSkill } from '@/lib/skills/base/tool/sendCollectedData.skill';
import { getCustomerContextSkill } from '@/lib/skills/base/tool/getCustomerContext.skill';
import { updateFormFieldSkill } from '@/lib/skills/base/tool/updateFormField.skill';
import { submitFormSkill } from '@/lib/skills/base/tool/submitForm.skill';
import { searchProductsSkill } from '@/lib/skills/base/tool/searchProducts.skill';
import { addToCartSkill } from '@/lib/skills/base/tool/addToCart.skill';
import { beginCheckoutSkill } from '@/lib/skills/base/tool/beginCheckout.skill';
import { sendProductRecommendationSkill } from '@/lib/skills/base/tool/sendProductRecommendation.skill';
import { triggerCustomerCallSkill } from '@/lib/skills/base/tool/triggerCustomerCall.skill';
import { requestSalesCallbackSkill } from '@/lib/skills/base/tool/requestSalesCallback.skill';
import { navigateDashboardTabSkill } from '@/lib/skills/base/tool/navigateDashboardTab.skill';

export const ALL_BASE_SKILLS: SkillDefinition[] = [
  activityQuerySkill,
  salesLeadEnrichmentSkill,
  crmReadContactsSkill,
  crmUpdateContactSkill,
  sendCollectedDataSkill,
  getCustomerContextSkill,
  updateFormFieldSkill,
  submitFormSkill,
  searchProductsSkill,
  addToCartSkill,
  beginCheckoutSkill,
  sendProductRecommendationSkill,
  triggerCustomerCallSkill,
  requestSalesCallbackSkill,
  navigateDashboardTabSkill,
];

export function registerAllBaseSkillsWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  for (const skill of ALL_BASE_SKILLS) {
    registry.registerBaseSkill(skill);
  }
}

