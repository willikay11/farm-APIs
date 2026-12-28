export const KtdaBlockStub = { name: 'KTDA Test Block', noOfBushes: 30 };
export const KtdaStaffMemberStub = {
  name: 'KTDA Test Picker',
  imageUrl: 'https://example.com/picker.jpg',
  type: 'day-bug',
  huddleRate: 0,
  amountPerKg: 1,
};

/**
 * A fixed, far-past date range so this test's own farm-kg/KTDA-kg series
 * can be asserted on exact numbers without any risk of colliding with
 * other tests' fixtures (which all use "today").
 */
export const KtdaTestDates = Array.from({ length: 11 }, (_, i) =>
  `2020-01-${String(i + 1).padStart(2, '0')}`,
);
