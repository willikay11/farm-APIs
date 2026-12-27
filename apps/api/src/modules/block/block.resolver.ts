import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { BlockService } from './block.service';
import { Block, CreateBlock } from './block.model';
import { UseGuards } from '@nestjs/common';
import { GqlAuthGuard } from '../auth/gql-jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Resolver()
@UseGuards(GqlAuthGuard)
export class BlockResolver {
  constructor(private blockService: BlockService) {}

  @Query(() => Block)
  async getBlock(@Args('id', { type: () => String }) id: string) {
    return await this.blockService.findById(id);
  }

  @Mutation(() => Block)
  async createBlock(
    @Args('block') block: CreateBlock,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return await this.blockService.create(block, currentUser.userId);
  }

  @Mutation(() => Block)
  async editBlock(
    @Args('id', { type: () => String }) id: string,
    @Args('block') block: CreateBlock,
    @Args('reason') reason: string,
    @CurrentUser() currentUser: { userId: string },
  ) {
    return await this.blockService.edit(id, block, currentUser.userId, reason);
  }

  @Query(() => [Block])
  async getBlocks() {
    return await this.blockService.findAll();
  }

  @Mutation(() => Block)
  async deactivate(@Args('id', { type: () => String }) id: string) {
    return await this.blockService.deactivate(id);
  }
}
