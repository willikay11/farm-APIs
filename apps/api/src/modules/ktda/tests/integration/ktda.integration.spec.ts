import { IntegrationTestManager } from '../../../../test/integrationTestManager';
import request from 'supertest-graphql';
import gql from 'graphql-tag';
import { Role } from '@farm/shared';
import {
  KtdaBlockStub,
  KtdaStaffMemberStub,
  KtdaTestDates,
  KtdaRbacTestDate,
} from '../stubs/ktda.stub';

describe('ktda service', () => {
  const integrationTestManager = new IntegrationTestManager();
  let ownerToken: string;
  let managerToken: string;
  let staffMemberId: string;
  let blockId: string;

  const createTransaction = async (date: string, amountTenths: number) => {
    await request(integrationTestManager.httpServer)
      .set('Authorization', `Bearer ${ownerToken}`)
      .mutate(gql`
        mutation (
          $staffMemberId: String!
          $blockId: String!
          $date: String!
          $amount: Float!
        ) {
          createTransaction(
            transaction: {
              staffMemberId: $staffMemberId
              blockId: $blockId
              date: $date
              amount: $amount
            }
          ) {
            id
          }
        }
      `)
      .variables({ staffMemberId, blockId, date, amount: amountTenths })
      .expectNoErrors();
  };

  const recordDelivery = async (
    token: string,
    date: string,
    reportedKg: number,
  ) => {
    return request<{ recordKtdaDelivery: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${token}`)
      .mutate(gql`
        mutation ($date: String!, $reportedKg: Float!) {
          recordKtdaDelivery(delivery: { date: $date, reportedKg: $reportedKg }) {
            id
          }
        }
      `)
      .variables({ date, reportedKg });
  };

  beforeAll(async () => {
    await integrationTestManager.beforeAll();
    ownerToken = integrationTestManager.getAuthTokenForTestUser();
    managerToken = await integrationTestManager.createAndLoginAs(
      Role.MANAGER,
      `0744${Date.now().toString().slice(-6)}`,
    );

    const blockResponse = await request<{ createBlock: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${ownerToken}`)
      .mutate(gql`
        mutation ($name: String!, $noOfBushes: Int!) {
          createBlock(block: { name: $name, noOfBushes: $noOfBushes }) {
            id
          }
        }
      `)
      .variables(KtdaBlockStub)
      .expectNoErrors();
    blockId = blockResponse.data.createBlock.id;

    const staffResponse = await request<{ createMember: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${ownerToken}`)
      .mutate(gql`
        mutation (
          $name: String!
          $imageUrl: String!
          $type: String!
          $huddleRate: Float!
          $amountPerKg: Float!
        ) {
          createMember(
            createStaffMember: {
              name: $name
              imageUrl: $imageUrl
              type: $type
              huddleRate: $huddleRate
              amountPerKg: $amountPerKg
            }
          ) {
            id
          }
        }
      `)
      .variables(KtdaStaffMemberStub)
      .expectNoErrors();
    staffMemberId = staffResponse.data.createMember.id;

    // D1-D7: farm 100kg, KTDA 98kg each day -> 2% gap, not enough history
    // yet for a baseline (needs 7 PRIOR days).
    for (let i = 0; i < 7; i++) {
      await createTransaction(KtdaTestDates[i], 1000);
      await recordDelivery(ownerToken, KtdaTestDates[i], 980).then((r) =>
        expect(r.errors).toBeUndefined(),
      );
    }

    // D8: farm 100kg, KTDA 90kg -> 10% gap. Baseline now computable from
    // the 7 prior days (avg 2%), threshold = max(2+2, 3) = 4% -> alert.
    await createTransaction(KtdaTestDates[7], 1000);
    await recordDelivery(ownerToken, KtdaTestDates[7], 900).then((r) =>
      expect(r.errors).toBeUndefined(),
    );

    // D9: farm 100kg, KTDA 99kg -> 1% gap. Baseline now avg of D1-D8
    // (2*7 + 10)/8 = 3%, threshold = max(3+2,3) = 5% -> no alert.
    await createTransaction(KtdaTestDates[8], 1000);
    await recordDelivery(ownerToken, KtdaTestDates[8], 990).then((r) =>
      expect(r.errors).toBeUndefined(),
    );

    // D10: farm 100kg, KTDA 105kg -> gap is NEGATIVE (KTDA over-reported).
    // Never alerts, regardless of magnitude.
    await createTransaction(KtdaTestDates[9], 1000);
    await recordDelivery(ownerToken, KtdaTestDates[9], 1050).then((r) =>
      expect(r.errors).toBeUndefined(),
    );

    // D11: KTDA reports a figure but there's no farm transaction that day
    // -> gapPercent is null (can't divide by zero), never alerts.
    await recordDelivery(ownerToken, KtdaTestDates[10], 950).then((r) =>
      expect(r.errors).toBeUndefined(),
    );
  });

  afterAll(async () => {
    await integrationTestManager.afterAll();
  });

  describe('recordKtdaDelivery', () => {
    it('allows a MANAGER to record', async () => {
      const response = await recordDelivery(managerToken, KtdaRbacTestDate, 500);
      expect(response.errors).toBeUndefined();
    });

    it('rejects a second record for the same day', async () => {
      const response = await recordDelivery(ownerToken, KtdaRbacTestDate, 600);
      expect(response.errors?.[0]?.message).toContain('already recorded');
    });
  });

  describe('correctKtdaDelivery', () => {
    it('is forbidden for a MANAGER', async () => {
      const response = await request(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${managerToken}`)
        .mutate(gql`
          mutation ($date: String!, $reportedKg: Float!, $reason: String!) {
            correctKtdaDelivery(
              delivery: { date: $date, reportedKg: $reportedKg, reason: $reason }
            ) {
              id
            }
          }
        `)
        .variables({ date: KtdaRbacTestDate, reportedKg: 600, reason: 'test' });

      expect(response.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    });

    it('requires a reason and updates the reported kg for OWNER', async () => {
      const response = await request<{
        correctKtdaDelivery: { reportedKg: number };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($date: String!, $reportedKg: Float!, $reason: String!) {
            correctKtdaDelivery(
              delivery: { date: $date, reportedKg: $reportedKg, reason: $reason }
            ) {
              reportedKg
            }
          }
        `)
        .variables({
          date: KtdaRbacTestDate,
          reportedKg: 600,
          reason: 'misread the SMS',
        })
        .expectNoErrors();

      expect(response.data.correctKtdaDelivery.reportedKg).toBe(600);
    });
  });

  describe('getKtdaGapReport', () => {
    it('computes gap%, rolling baseline and alerts across the series', async () => {
      const response = await request<{
        getKtdaGapReport: {
          date: string;
          farmKg: number;
          ktdaKg: number;
          gapPercent: number | null;
          rollingBaselinePercent: number | null;
          alertTriggered: boolean;
        }[];
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .query(gql`
          query ($startDate: String!, $endDate: String!) {
            getKtdaGapReport(startDate: $startDate, endDate: $endDate) {
              date
              farmKg
              ktdaKg
              gapPercent
              rollingBaselinePercent
              alertTriggered
            }
          }
        `)
        .variables({ startDate: KtdaTestDates[0], endDate: KtdaTestDates[10] })
        .expectNoErrors();

      const byDate = new Map(
        response.data.getKtdaGapReport.map((d) => [d.date, d]),
      );

      // D7 (index 6): still within the first 7 days, not enough PRIOR
      // history for a baseline.
      const day7 = byDate.get(KtdaTestDates[6])!;
      expect(day7.rollingBaselinePercent).toBeNull();
      expect(day7.alertTriggered).toBe(false);

      // D8: baseline = 2%, threshold = 4%, gap = 10% -> alert.
      const day8 = byDate.get(KtdaTestDates[7])!;
      expect(day8.rollingBaselinePercent).toBeCloseTo(2);
      expect(day8.gapPercent).toBeCloseTo(10);
      expect(day8.alertTriggered).toBe(true);

      // D9: baseline = 3%, threshold = 5%, gap = 1% -> no alert.
      const day9 = byDate.get(KtdaTestDates[8])!;
      expect(day9.rollingBaselinePercent).toBeCloseTo(3);
      expect(day9.gapPercent).toBeCloseTo(1);
      expect(day9.alertTriggered).toBe(false);

      // D10: negative gap (KTDA over-reported) -> never alerts.
      const day10 = byDate.get(KtdaTestDates[9])!;
      expect(day10.gapPercent).toBeCloseTo(-5);
      expect(day10.alertTriggered).toBe(false);

      // D11: no farm transaction that day -> gapPercent is null.
      const day11 = byDate.get(KtdaTestDates[10])!;
      expect(day11.farmKg).toBe(0);
      expect(day11.gapPercent).toBeNull();
      expect(day11.alertTriggered).toBe(false);
    });
  });
});
