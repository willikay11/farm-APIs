export const KtdaBlockStub = { name: 'KTDA Test Block', noOfBushes: 30 };
export const KtdaStaffMemberStub = {
  name: 'KTDA Test Picker',
  imageUrl: 'https://example.com/picker.jpg',
  type: 'day-bug',
  huddleRate: 0,
  amountPerKg: 1,
};

/**
 * A far-past, but run-unique, date range: KtdaDelivery enforces one row
 * per day, and this suite's fixtures are never truncated between runs
 * (same convention as every other integration test here), so a fixed
 * date range would collide with itself on a rerun. The offset varies by
 * the current timestamp so each run gets its own 11 consecutive days.
 */
const baseDate = new Date(2000, 0, 1 + (Date.now() % 100000));
export const KtdaTestDates = Array.from({ length: 11 }, (_, i) => {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + i);
  return d.toISOString().slice(0, 10);
});

// A day well outside the series above, for the record/correct RBAC tests.
const rbacDate = new Date(baseDate);
rbacDate.setDate(rbacDate.getDate() + 30);
export const KtdaRbacTestDate = rbacDate.toISOString().slice(0, 10);
