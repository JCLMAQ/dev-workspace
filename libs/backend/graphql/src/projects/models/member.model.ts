import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('Member')
export class MemberNode {
  @Field(() => Int) id!: number;
  @Field() email!: string;
}
