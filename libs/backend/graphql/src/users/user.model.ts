import { Field, InputType, ObjectType, PartialType } from '@nestjs/graphql';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

@ObjectType('AdminUser')
export class AdminUserNode {
  @Field(() => String) id!: string;
  @Field(() => String) name!: string;
  @Field(() => String) email!: string;
}

@InputType('CreateUserInput')
export class CreateUserInput {
  @Field(() => String)
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  name!: string;

  @Field(() => String)
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

@InputType('UpdateUserInput')
export class UpdateUserInput extends PartialType(CreateUserInput, { skipNullProperties: false }) {}
