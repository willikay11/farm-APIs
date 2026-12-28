import { IntegrationTestManager } from '../../../../test/integrationTestManager';
import request from 'supertest-graphql';
import gql from 'graphql-tag';
import * as dayjs from 'dayjs';
import {
  DashboardBlockStub,
  DashboardExpenseStub,
  DashboardExpectedPayoutAmount,
  DashboardStaffMemberStub,
  DashboardTransactionAmountTenths,
} from '../stubs/dashboard.stub';

describe('dashboard service', () => {
  const integrationTestManager = new IntegrationTestManager();
  let authToken: string;
  let blockId: string;
  let staffMemberId: string;
  let expenseCategory: string;
  const today = dayjs().format('YYYY-MM-DD');
  const startDate = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
  const endDate = dayjs().add(1, 'day').format('YYYY-MM-DD');

  beforeAll(async () => {
    await integrationTestManager.beforeAll();
    authToken = integrationTestManager.getAuthTokenForTestUser();

    const blockResponse = await request<{ createBlock: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${authToken}`)
      .mutate(gql`
        mutation CreateBlock($name: String!, $noOfBushes: Int!) {
          createBlock(block: { name: $name, noOfBushes: $noOfBushes }) {
            id
          }
        }
      `)
      .variables(DashboardBlockStub)
      .expectNoErrors();
    blockId = blockResponse.data.createBlock.id;

    const staffResponse = await request<{ createMember: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${authToken}`)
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
      .variables(DashboardStaffMemberStub)
      .expectNoErrors();
    staffMemberId = staffResponse.data.createMember.id;
    expenseCategory = `${DashboardExpenseStub.typePrefix}-${staffMemberId}`;

    const transactionResponse = await request<{
      createTransaction: { id: string };
    }>(integrationTestManager.httpServer)
      .set('Authorization', `Bearer ${authToken}`)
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
        amount: DashboardTransactionAmountTenths,
      })
      .expectNoErrors();
    const transactionId = transactionResponse.data.createTransaction.id;

    await request<{ checkout: string }>(integrationTestManager.httpServer)
      .set('Authorization', `Bearer ${authToken}`)
      .mutate(gql`
        mutation Checkout(
          $transactions: [String!]!
          $date: String!
          $payoutMethod: String!
        ) {
          checkout(
            transactions: {
              transactions: $transactions
              date: $date
              payoutMethod: $payoutMethod
            }
          )
        }
      `)
      .variables({
        transactions: [transactionId],
        date: today,
        payoutMethod: 'M-Pesa',
      })
      .expectNoErrors();

    await request<{ createExpense: { id: string } }>(
      integrationTestManager.httpServer,
    )
      .set('Authorization', `Bearer ${authToken}`)
      .mutate(gql`
        mutation CreateExpense(
          $type: String!
          $date: String!
          $payoutMethod: String!
          $amount: Float!
        ) {
          createExpense(
            expense: {
              type: $type
              date: $date
              payoutMethod: $payoutMethod
              amount: $amount
            }
          ) {
            id
          }
        }
      `)
      .variables({
        type: expenseCategory,
        payoutMethod: DashboardExpenseStub.payoutMethod,
        amount: DashboardExpenseStub.amount,
        date: today,
      })
      .expectNoErrors();
  });

  afterAll(async () => {
    await integrationTestManager.afterAll();
  });

  describe('getPickingTotals', () => {
    it('sums the kg picked over the date range, by period, block and staff member', async () => {
      const response = await request<{
        getPickingTotals: {
          totalKg: number;
          byPeriod: { period: string; kg: number }[];
          byBlock: { blockId: string; blockName: string; kg: number }[];
          byStaffMember: {
            staffMemberId: string;
            staffMemberName: string;
            kg: number;
          }[];
        };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${authToken}`)
        .query(gql`
          query GetPickingTotals($startDate: String!, $endDate: String!) {
            getPickingTotals(startDate: $startDate, endDate: $endDate) {
              totalKg
              byPeriod {
                period
                kg
              }
              byBlock {
                blockId
                blockName
                kg
              }
              byStaffMember {
                staffMemberId
                staffMemberName
                kg
              }
            }
          }
        `)
        .variables({ startDate, endDate })
        .expectNoErrors();

      const totals = response.data.getPickingTotals;
      // Scoped to this run's own block/staff member — the overall total can
      // legitimately include other data in the date range, so it's not
      // asserted on directly.
      expect(
        totals.byBlock.find((b) => b.blockId === blockId)?.kg,
      ).toBe(DashboardTransactionAmountTenths / 10);
      expect(
        totals.byStaffMember.find((s) => s.staffMemberId === staffMemberId)
          ?.kg,
      ).toBe(DashboardTransactionAmountTenths / 10);
    });
  });

  describe('getPayoutTotals', () => {
    it('sums the LEAF_PAYMENT expenses created by checkout, not the generic expense', async () => {
      const response = await request<{
        getPayoutTotals: {
          totalAmount: number;
          byStaffMember: {
            staffMemberId: string;
            staffMemberName: string;
            amount: number;
          }[];
        };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${authToken}`)
        .query(gql`
          query GetPayoutTotals($startDate: String!, $endDate: String!) {
            getPayoutTotals(startDate: $startDate, endDate: $endDate) {
              totalAmount
              byStaffMember {
                staffMemberId
                staffMemberName
                amount
              }
            }
          }
        `)
        .variables({ startDate, endDate })
        .expectNoErrors();

      const totals = response.data.getPayoutTotals;
      expect(
        totals.byStaffMember.find((s) => s.staffMemberId === staffMemberId)
          ?.amount,
      ).toBe(DashboardExpectedPayoutAmount);
    });
  });

  describe('getExpenseTotals', () => {
    it('sums non-LEAF_PAYMENT expenses only', async () => {
      const response = await request<{
        getExpenseTotals: {
          totalAmount: number;
          byCategory: { category: string; amount: number }[];
        };
      }>(integrationTestManager.httpServer)
        .set('Authorization', `Bearer ${authToken}`)
        .query(gql`
          query GetExpenseTotals($startDate: String!, $endDate: String!) {
            getExpenseTotals(startDate: $startDate, endDate: $endDate) {
              totalAmount
              byCategory {
                category
                amount
              }
            }
          }
        `)
        .variables({ startDate, endDate })
        .expectNoErrors();

      const totals = response.data.getExpenseTotals;
      expect(
        totals.byCategory.find((c) => c.category === expenseCategory)?.amount,
      ).toBe(DashboardExpenseStub.amount);
      expect(
        totals.byCategory.find((c) => c.category === 'LEAF_PAYMENT'),
      ).toBeUndefined();
    });
  });
});
