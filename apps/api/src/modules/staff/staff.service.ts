import { BadRequestException, Injectable } from '@nestjs/common';
import { StaffMember } from './entities/staff.entity';
import { StaffMemberRevision } from './entities/staffMemberRevision.entity';
import { Payout } from './entities/payout.entity';
import {
  CreatePayout,
  CreateStaffMember,
  EditStaffMember,
} from './staff.model';
import { Sequelize } from 'sequelize-typescript';
import { InjectModel } from '@nestjs/sequelize';
import { reviseRecord } from '../../core/revise-record';
import { correctRecord } from '../../core/correct-record';

@Injectable()
export class StaffService {
  constructor(
    private readonly sequelize: Sequelize,

    @InjectModel(StaffMember)
    private readonly staffMemberRepository: typeof StaffMember,

    @InjectModel(StaffMemberRevision)
    private readonly staffMemberRevisionRepository: typeof StaffMemberRevision,

    @InjectModel(Payout)
    private readonly payoutRepository: typeof Payout,
  ) {}

  async create(staffMember: CreateStaffMember, createdBy: string) {
    try {
      return await this.sequelize.transaction(async (t) => {
        const staff = await this.staffMemberRepository.create<StaffMember>(
          {
            type: staffMember.type,
            name: staffMember.name,
            imageUrl: staffMember.imageUrl,
            createdBy,
          },
          { transaction: t },
        );

        await this.payoutRepository.create<Payout>(
          {
            staffMemberId: staff.id,
            huddleRate: staffMember.huddleRate,
            retainer: staffMember.retainer,
            amountPerKg: staffMember.amountPerKg,
            phoneNumber: staffMember.phoneNumber,
            createdBy,
          },
          { transaction: t },
        );

        return staff;
      });
    } catch (e) {
      console.log(e);
      throw new Error(e);
    }
  }

  /**
   * Updates the staff member's identity fields in place (id never changes
   * — Payout, Transaction, Target and Expense reference it) and replaces
   * their current payout with a corrected one.
   */
  async edit(
    id: string,
    staffMember: EditStaffMember,
    changedBy: string,
    reason: string,
  ) {
    try {
      return await this.sequelize.transaction(async (t) => {
        const staff = await this.staffMemberRepository.findOne({
          where: { id },
        });

        if (!staff) return new BadRequestException('Staff member not found');

        const newStaff = await reviseRecord({
          revisionModel: this.staffMemberRevisionRepository,
          idField: 'staffMemberId',
          current: staff,
          changes: {
            name: staffMember.name,
            type: staffMember.type,
            imageUrl: staffMember.imageUrl,
          },
          changedBy,
          reason,
          transaction: t,
        });

        const currentPayout = await this.payoutRepository.findOne({
          where: { staffMemberId: id },
        });

        const newPayout = currentPayout
          ? await correctRecord({
              model: this.payoutRepository,
              current: currentPayout,
              changes: {
                huddleRate: staffMember.huddleRate,
                retainer: staffMember.retainer,
                amountPerKg: staffMember.amountPerKg,
                phoneNumber: staffMember.phoneNumber,
              },
              createdBy: changedBy,
              reason,
              transaction: t,
            })
          : await this.payoutRepository.create<Payout>(
              {
                staffMemberId: id,
                huddleRate: staffMember.huddleRate,
                retainer: staffMember.retainer,
                amountPerKg: staffMember.amountPerKg,
                phoneNumber: staffMember.phoneNumber,
                createdBy: changedBy,
              },
              { transaction: t },
            );

        return {
          ...newStaff.toJSON(),
          payout: {
            ...newPayout.toJSON(),
          },
        };
      });
    } catch (e) {
      throw new Error(e);
    }
  }

  async editPayout(
    id: string,
    payout: CreatePayout,
    changedBy: string,
    reason: string,
  ) {
    try {
      const staff = await this.staffMemberRepository.findOne({
        where: {
          id,
        },
      });

      if (!staff) return new BadRequestException('Staff member not found');

      const currentPayout = await this.payoutRepository.findOne({
        where: { staffMemberId: id },
      });

      if (!currentPayout)
        return new BadRequestException(
          'No payout exists for this staff member',
        );

      return await this.sequelize.transaction((t) =>
        correctRecord({
          model: this.payoutRepository,
          current: currentPayout,
          changes: {
            huddleRate: payout.huddleRate,
            retainer: payout.retainer,
            amountPerKg: payout.amountPerKg,
            phoneNumber: payout.phoneNumber,
          },
          createdBy: changedBy,
          reason,
          transaction: t,
        }),
      );
    } catch (e) {
      throw new Error(e);
    }
  }

  async deactivate(id: string) {
    try {
      return await this.staffMemberRepository.destroy<StaffMember>({
        where: {
          id,
        },
      });
    } catch (e) {
      throw new BadRequestException('No staff member exists');
    }
  }
  async findById(id: string) {
    try {
      return await this.staffMemberRepository.findOne<StaffMember>({
        where: {
          id,
        },
      });
    } catch (e) {
      throw new BadRequestException('No staff member exists');
    }
  }

  async findAll() {
    const staffMembers = await this.staffMemberRepository.findAll({
      include: [Payout],
    });

    return staffMembers.map((staffMember) => {
      const payout = staffMember.payout[0];
      return {
        id: staffMember.id,
        name: staffMember.name,
        imageUrl: staffMember.imageUrl,
        type: staffMember.type,
        createdAt: staffMember.createdAt,
        updatedAt: staffMember.updatedAt,
        payout: {
          id: payout.id,
          huddleRate: payout.huddleRate,
          amountPerKg: payout.amountPerKg,
          retainer: payout.retainer,
          createdAt: payout.createdAt,
          updatedAt: payout.updatedAt,
        },
      };
    });
  }
}
