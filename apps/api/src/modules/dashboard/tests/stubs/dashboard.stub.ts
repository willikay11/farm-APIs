export const DashboardBlockStub = {
  name: 'Dashboard Test Block',
  noOfBushes: 500,
};

export const DashboardStaffMemberStub = {
  name: 'Dashboard Test Picker',
  imageUrl: 'https://cdn.jsdelivr.net/gh/alohe/avatars/png/memo_3.png',
  type: 'day-bug',
  // 16kg free, in tenths of a kg.
  huddleRate: 160,
  // KES per whole kg above the free amount.
  amountPerKg: 13,
};

// 20kg picked, in tenths of a kg -> 4kg above the 16kg free threshold,
// so expected pay on checkout is 4 * 13 = 52 KES.
export const DashboardTransactionAmountTenths = 200;
export const DashboardExpectedPayoutAmount = 52;

export const DashboardExpenseStub = {
  // The spec appends a unique suffix so repeated runs against a shared dev
  // DB don't accumulate into the same byCategory bucket.
  typePrefix: 'FERTILIZER',
  payoutMethod: 'Cash',
  amount: 500,
};
