import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Block } from './entities/block.entity';
import { BlockRevision } from './entities/blockRevision.entity';
import { CreateBlock } from './block.model';
import { reviseRecord } from '../../core/revise-record';

@Injectable()
export class BlockService {
  constructor(
    private readonly sequelize: Sequelize,

    @InjectModel(Block)
    private readonly blockRepository: typeof Block,

    @InjectModel(BlockRevision)
    private readonly blockRevisionRepository: typeof BlockRevision,
  ) {}

  async create(block: CreateBlock, createdBy: string) {
    try {
      return this.blockRepository.create<Block>({ ...block, createdBy });
    } catch (e) {
      throw new Error(e);
    }
  }

  async findAll() {
    return await this.blockRepository.findAll();
  }

  async findById(id: string) {
    try {
      return await this.blockRepository.findOne<Block>({
        where: {
          id,
        },
      });
    } catch (e) {
      throw new BadRequestException('No block exists');
    }
  }

  async edit(
    id: string,
    editBlock: CreateBlock,
    changedBy: string,
    reason: string,
  ) {
    try {
      const block = await this.blockRepository.findOne({
        where: {
          id,
        },
      });

      if (!block) return new BadRequestException('Block not found');

      return this.sequelize.transaction((t) =>
        reviseRecord({
          revisionModel: this.blockRevisionRepository,
          idField: 'blockId',
          current: block,
          changes: {
            name: editBlock.name,
            owner: editBlock.owner,
            noOfBushes: editBlock.noOfBushes,
          },
          changedBy,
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
      return await this.blockRepository.destroy<Block>({
        where: {
          id,
        },
      });
    } catch (e) {
      throw new BadRequestException('No block exists');
    }
  }
}
