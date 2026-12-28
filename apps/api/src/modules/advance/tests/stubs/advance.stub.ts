export const AdvanceBlockStub = {
  name: 'Advance Test Block',
  noOfBushes: 50,
};

export const AdvanceStaffMemberStub = {
  name: 'Advance Test Picker',
  imageUrl: 'https://cdn.jsdelivr.net/gh/alohe/avatars/png/memo_3.png',
  type: 'day-bug',
  // 16kg free, in tenths of a kg.
  huddleRate: 160,
  // KES per whole kg above the free amount.
  amountPerKg: 13,
};

// 100kg picked, in tenths of a kg -> 84kg above the 16kg free threshold,
// so trailing pay is 84 * 13 = 1092 KES.
export const AdvanceTransactionAmountTenths = 1000;
export const AdvanceExpectedTrailingPay = 1092;

// A round number for the test, unrelated to the default 30% in the seed
// migration — set explicitly in each test run via updateFarmSettings so
// the math doesn't depend on what any other test left the shared
// FarmSettings singleton row at.
export const AdvanceTestCapPercent = 50;
export const AdvanceExpectedCap = Math.floor(
  (AdvanceExpectedTrailingPay * AdvanceTestCapPercent) / 100,
); // 546
