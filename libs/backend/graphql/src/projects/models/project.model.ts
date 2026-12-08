import { Field, Int, ObjectType } from '@nestjs/graphql';
import { MemberNode } from './member.model';

@ObjectType('Project')
export class ProjectNode {
  @Field(() => Int) id!: number;
  @Field() name!: string;
  @Field(() => MemberNode) owner!: MemberNode;
}
