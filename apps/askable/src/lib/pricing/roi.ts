export type RoiInputs = {
  monthlyCalls: number;
  hourlyRate: number;
  averageHandleTimeMinutes?: number;
  automationRate?: number;
  monthlyInvestment?: number;
};

export type RoiOutputs = {
  monthlySavings: number;
  annualSavings: number;
  paybackDays: number | null;
};

export function calculateRoi({
  monthlyCalls,
  hourlyRate,
  averageHandleTimeMinutes = 6,
  automationRate = 0.8,
  monthlyInvestment = 299,
}: RoiInputs): RoiOutputs {
  const monthlySavings = ((monthlyCalls * averageHandleTimeMinutes) / 60) * hourlyRate * automationRate;
  const annualSavings = monthlySavings * 12;
  if (monthlySavings <= 0 || monthlyInvestment <= 0) {
    return { monthlySavings, annualSavings, paybackDays: null };
  }
  const dailySavings = monthlySavings / 30;
  const paybackDays = dailySavings > 0 ? monthlyInvestment / dailySavings : null;
  return { monthlySavings, annualSavings, paybackDays };
}
