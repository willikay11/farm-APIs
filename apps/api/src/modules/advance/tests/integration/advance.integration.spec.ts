import { IntegrationTestManager } from '../../../../test/integrationTestManager';
import request from 'supertest-graphql';
import gql from 'graphql-tag';
import * as dayjs from 'dayjs';
import { Role } from '@farm/shared';
import {
  AdvanceBlockStub,
  AdvanceExpectedCap,
  AdvanceExpectedTrailingPay,
  AdvanceStaffMemberStub,
  AdvanceTestCapPercent,
  AdvanceTransactionAmountTenths,
} from '../stubs/advance.stub';

describe('advance service', () => {
  const integrationTestManager = new IntegrationTestManager();
  let ownerToken: string;
  let managerToken: string;
  let staffMemberId: string;
  let blockId: string;
  const today = dayjs().format('YYYY-MM-DD');

  beforeAll(async () => {
    await integrationTestManager.beforeAll();
    ownerToken = integrationTestManager.getAuthTokenForTestUser();
    managerToken = await integrationTestManager.createAndLoginAs(
      Role.MANAGER,
      `0733${Date.now().toString().slice(-6)}`,
    );

    // Pin the cap percentage to a known value for this run, regardless of
    // what any other test left the shared FarmSettings singleton row at.
    await request(integrationTestManager.httpServer)
      .set('Authorization', `Bearer ${ownerToken}`)
      .mutate(gql`
        mutation ($advanceCapPercent: Int!) {
          updateFarmSettings(advanceCapPercent: $advanceCapPercent) {
            advanceCapPercent
          }
        }
      `)
      .variables({ advanceCapPercent: AdvanceTestCapPercent })
      .expectNoErrors();

    const blockResponse = await request<{ createBlock: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${ownerToken}`)
      .mutate(gql`
        mutation CreateBlock($name: String!, $noOfBushes: Int!) {
          createBlock(block: { name: $name, noOfBushes: $noOfBushes }) {
            id
          }
        }
      `)
      .variables(AdvanceBlockStub)
      .expectNoErrors();
    blockId = blockResponse.data.createBlock.id;

    const staffResponse = await request<{ createMember: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${ownerToken}`)
      .mutate(gql`
        mutation CreateMember(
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
      .variables(AdvanceStaffMemberStub)
      .expectNoErrors();
    staffMemberId = staffResponse.data.createMember.id;

    await request<{ createTransaction: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${ownerToken}`)
      .mutate(gql`
        mutation CreateTransaction(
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
      .variables({
        staffMemberId,
        blockId,
        date: today,
        amount: AdvanceTransactionAmountTenths,
      })
      .expectNoErrors();
  });

  afterAll(async () => {
    await integrationTestManager.afterAll();
  });

  describe('getAdvanceCapInfo', () => {
    it('computes the cap from trailing 30-day pay and the configured percentage', async () => {
      const response = await request<{
        getAdvanceCapInfo: { cap: number; outstanding: number; available: number };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .query(gql`
          query ($staffMemberId: String!) {
            getAdvanceCapInfo(staffMemberId: $staffMemberId) {
              cap
              outstanding
              available
            }
          }
        `)
        .variables({ staffMemberId })
        .expectNoErrors();

      expect(response.data.getAdvanceCapInfo).toEqual({
        cap: AdvanceExpectedCap,
        outstanding: 0,
        available: AdvanceExpectedCap,
      });
    });
  });

  describe('requestAdvance', () => {
    it('rejects a request above the available cap', async () => {
      const response = await request(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($staffMemberId: String!, $amount: Float!) {
            requestAdvance(
              advance: { staffMemberId: $staffMemberId, amount: $amount }
            ) {
              id
            }
          }
        `)
        .variables({ staffMemberId, amount: AdvanceExpectedCap + 100 });

      expect(response.errors?.[0]?.message).toContain('exceeds the available cap');
    });

    it('allows a MANAGER to request within the cap', async () => {
      const response = await request<{
        requestAdvance: { id: string; status: string };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${managerToken}`)
        .mutate(gql`
          mutation ($staffMemberId: String!, $amount: Float!) {
            requestAdvance(
              advance: { staffMemberId: $staffMemberId, amount: $amount }
            ) {
              id
              status
            }
          }
        `)
        .variables({ staffMemberId, amount: AdvanceExpectedCap })
        .expectNoErrors();

      expect(response.data.requestAdvance.status).toBe('PENDING');
    });
  });

  describe('approveAdvance', () => {
    let advanceId: string;

    beforeAll(async () => {
      const response = await request<{
        requestAdvance: { id: string };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($staffMemberId: String!, $amount: Float!) {
            requestAdvance(
              advance: { staffMemberId: $staffMemberId, amount: $amount }
            ) {
              id
            }
          }
        `)
        .variables({ staffMemberId, amount: 100 })
        .expectNoErrors();
      advanceId = response.data.requestAdvance.id;
    });

    it('is forbidden for a MANAGER', async () => {
      const response = await request(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${managerToken}`)
        .mutate(gql`
          mutation ($id: String!) {
            approveAdvance(id: $id, payoutMethod: "M-Pesa") {
              id
            }
          }
        `)
        .variables({ id: advanceId });

      expect(response.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    });

    it('records the disbursement and sets the outstanding balance, for OWNER', async () => {
      const response = await request<{
        approveAdvance: {
          status: string;
          amount: number;
          outstandingBalance: number;
        };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($id: String!) {
            approveAdvance(id: $id, payoutMethod: "M-Pesa") {
              status
              amount
              outstandingBalance
            }
          }
        `)
        .variables({ id: advanceId })
        .expectNoErrors();

      expect(response.data.approveAdvance).toEqual({
        status: 'APPROVED',
        amount: 100,
        outstandingBalance: 100,
      });
    });
  });

  describe('rejectAdvance', () => {
    it('requires a reason and records it', async () => {
      const requested = await request<{ requestAdvance: { id: string } }>(
        integrationTestManager.httpServer,
      )
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($staffMemberId: String!, $amount: Float!) {
            requestAdvance(
              advance: { staffMemberId: $staffMemberId, amount: $amount }
            ) {
              id
            }
          }
        `)
        .variables({ staffMemberId, amount: 50 })
        .expectNoErrors();

      const response = await request<{
        rejectAdvance: { status: string; rejectionReason: string };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($id: String!, $reason: String!) {
            rejectAdvance(id: $id, reason: $reason) {
              status
              rejectionReason
            }
          }
        `)
        .variables({ id: requested.data.requestAdvance.id, reason: 'not needed' })
        .expectNoErrors();

      expect(response.data.rejectAdvance).toEqual({
        status: 'REJECTED',
        rejectionReason: 'not needed',
      });
    });
  });

  describe('checkout deduction', () => {
    it('deducts the outstanding advance balance from the net pay and marks it REPAID', async () => {
      // A fresh worker/block/transaction/advance, isolated from the
      // other describe blocks above, so this doesn't depend on their
      // outstanding-balance side effects.
      const block = await request<{ createBlock: { id: string } }>(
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
        .variables({ name: 'Advance Checkout Block', noOfBushes: 20 })
        .expectNoErrors();

      const staff = await request<{ createMember: { id: string } }>(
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
        .variables({
          name: 'Advance Checkout Picker',
          imageUrl: AdvanceStaffMemberStub.imageUrl,
          type: AdvanceStaffMemberStub.type,
          huddleRate: AdvanceStaffMemberStub.huddleRate,
          amountPerKg: AdvanceStaffMemberStub.amountPerKg,
        })
        .expectNoErrors();
      const checkoutStaffMemberId = staff.data.createMember.id;

      const transaction = await request<{
        createTransaction: { id: string };
      }>(integrationTestManager.httpServer)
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
        .variables({
          staffMemberId: checkoutStaffMemberId,
          blockId: block.data.createBlock.id,
          date: today,
          amount: AdvanceTransactionAmountTenths,
        })
        .expectNoErrors();
      const transactionId = transaction.data.createTransaction.id;

      const advanceAmount = 200; // well within this worker's own cap
      const requested = await request<{ requestAdvance: { id: string } }>(
        integrationTestManager.httpServer,
      )
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($staffMemberId: String!, $amount: Float!) {
            requestAdvance(
              advance: { staffMemberId: $staffMemberId, amount: $amount }
            ) {
              id
            }
          }
        `)
        .variables({ staffMemberId: checkoutStaffMemberId, amount: advanceAmount })
        .expectNoErrors();

      await request(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($id: String!) {
            approveAdvance(id: $id, payoutMethod: "M-Pesa") {
              id
            }
          }
        `)
        .variables({ id: requested.data.requestAdvance.id })
        .expectNoErrors();

      await request(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .mutate(gql`
          mutation ($transactions: [String!]!, $date: String!) {
            checkout(
              transactions: {
                transactions: $transactions
                date: $date
                payoutMethod: "M-Pesa"
              }
            )
          }
        `)
        .variables({ transactions: [transactionId], date: today })
        .expectNoErrors();

      const advances = await request<{
        getAdvances: { status: string; outstandingBalance: number }[];
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .query(gql`
          query ($staffMemberId: String!) {
            getAdvances(staffMemberId: $staffMemberId) {
              status
              outstandingBalance
            }
          }
        `)
        .variables({ staffMemberId: checkoutStaffMemberId })
        .expectNoErrors();

      expect(advances.data.getAdvances[0]).toEqual({
        status: 'REPAID',
        outstandingBalance: 0,
      });

      const expectedNetPay = AdvanceExpectedTrailingPay - advanceAmount;
      const payoutTotals = await request<{
        getPayoutTotals: { byStaffMember: { staffMemberId: string; amount: number }[] };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${ownerToken}`)
        .query(gql`
          query ($startDate: String!, $endDate: String!) {
            getPayoutTotals(startDate: $startDate, endDate: $endDate) {
              byStaffMember {
                staffMemberId
                amount
              }
            }
          }
        `)
        .variables({
          startDate: dayjs().subtract(1, 'day').format('YYYY-MM-DD'),
          endDate: dayjs().add(1, 'day').format('YYYY-MM-DD'),
        })
        .expectNoErrors();

      const staffPayout = payoutTotals.data.getPayoutTotals.byStaffMember.find(
        (s) => s.staffMemberId === checkoutStaffMemberId,
      );
      // ADVANCE_PAYMENT (advanceAmount) + LEAF_PAYMENT net pay
      // (expectedNetPay) both roll into payout totals for this worker.
      expect(staffPayout?.amount).toBe(advanceAmount + expectedNetPay);
    });
  });
});
