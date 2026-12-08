import { Field, GraphQLISODateTime, Int, ObjectType, registerEnumType } from '@nestjs/graphql';

enum DictioEntryType {
  WORD = 'WORD',
  PHRASE = 'PHRASE',
  SENTENCE = 'SENTENCE',
  IDIOM = 'IDIOM',
  TAG = 'TAG',
}
registerEnumType(DictioEntryType, { name: 'DictioEntryType' });

enum TodoState {
  CREATION = 'CREATION',
  STANDBY = 'STANDBY',
  RUNNING = 'RUNNING',
  DONE = 'DONE',
}
registerEnumType(TodoState, { name: 'TodoState' });

enum TaskState {
  CREATION = 'CREATION',
  STANDBY = 'STANDBY',
  RUNNING = 'RUNNING',
  DONE = 'DONE',
}
registerEnumType(TaskState, { name: 'TaskState' });

@ObjectType('Post')
export class PostNode {
  @Field(() => String) id!: string;
  @Field(() => String) title!: string;
  @Field(() => String, { nullable: true }) content!: string | null;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@ObjectType('Category')
export class CategoryNode {
  @Field(() => String) id!: string;
  @Field(() => String) name!: string;
  @Field(() => Int) orderCategory!: number;
}

@ObjectType('Comment')
export class CommentNode {
  @Field(() => String) id!: string;
  @Field(() => String) postId!: string;
  @Field(() => Int) orderComment!: number;
  @Field(() => String, { nullable: true }) content!: string | null;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
}

@ObjectType('UserFollowerLink')
export class UserFollowerLinkNode {
  @Field(() => String) user_id!: string;
  @Field(() => String) follower_id!: string;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
}

@ObjectType('UserPostLikeLink')
export class UserPostLikeLinkNode {
  @Field(() => String) user_id!: string;
  @Field(() => String) post_id!: string;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
}

@ObjectType('Story')
export class StoryNode {
  @Field(() => String) id!: string;
  @Field(() => String) caption!: string;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
}

@ObjectType('Language')
export class LanguageNode {
  @Field(() => Int) id!: number;
  @Field(() => String) code!: string;
  @Field(() => String) name!: string;
}

@ObjectType('Word')
export class WordNode {
  @Field(() => Int) id!: number;
  @Field(() => String) slug!: string;
  @Field(() => DictioEntryType) type!: DictioEntryType;
}

@ObjectType('Translation')
export class TranslationNode {
  @Field(() => Int) id!: number;
  @Field(() => String) text!: string;
  @Field(() => String, { nullable: true }) definition!: string | null;
  @Field(() => Int) wordId!: number;
  @Field(() => Int) languageId!: number;
}

@ObjectType('TagValue')
export class TagValueNode {
  @Field(() => Int) id!: number;
  @Field(() => String) name!: string;
  @Field(() => Int) position!: number;
  @Field(() => String, { nullable: true }) color!: string | null;
  @Field(() => Int) tagCategoriesId!: number;
  @Field(() => Int, { nullable: true }) mainTagId!: number | null;
}

@ObjectType('TagCategories')
export class TagCategoriesNode {
  @Field(() => Int) id!: number;
  @Field(() => String) modelName!: string;
  @Field(() => String, { nullable: true }) description!: string | null;
}

@ObjectType('TagTranslate')
export class TagTranslateNode {
  @Field(() => Int) id!: number;
  @Field(() => Int) languageId!: number;
  @Field(() => String) translation!: string;
  @Field(() => Int) tagId!: number;
  @Field(() => String, { nullable: true }) description!: string | null;
}

@ObjectType('User')
export class UserNode {
  @Field(() => String) id!: string;
  @Field(() => String) name!: string;
  @Field(() => String, { nullable: true }) firstName!: string | null;
  @Field(() => String, { nullable: true }) lastName!: string | null;
  @Field(() => String, { nullable: true }) nickName!: string | null;
  @Field(() => String, { nullable: true }) photoUrl!: string | null;
  @Field(() => String, { nullable: true }) jobTitle!: string | null;
}

@ObjectType('Phone')
export class PhoneNode {
  @Field(() => Int) id!: number;
  @Field(() => String) countryCode!: string;
  @Field(() => String) countryIso!: string;
  @Field(() => String) number!: string;
  @Field(() => String, { nullable: true }) extension!: string | null;
  @Field(() => Boolean) isPrimary!: boolean;
}

@ObjectType('Address')
export class AddressNode {
  @Field(() => Int) id!: number;
  @Field(() => String) street!: string;
  @Field(() => String) buildingNum!: string;
  @Field(() => String) aptNum!: string;
  @Field(() => String) city!: string;
  @Field(() => String) state!: string;
  @Field(() => String) zipCode!: string;
  @Field(() => String) country!: string;
  @Field(() => String) countryIso!: string;
  @Field(() => Boolean) isPrimary!: boolean;
}

@ObjectType('UserSecret')
export class UserSecretNode {
  @Field(() => Int) id!: number;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@ObjectType('Profile')
export class ProfileNode {
  @Field(() => Int) id!: number;
  @Field(() => Int) orderProfile!: number;
  @Field(() => String) bio!: string;
}

@ObjectType('RefreshToken')
export class RefreshTokenNode {
  @Field(() => Int) id!: number;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@ObjectType('ApiKey')
export class ApiKeyNode {
  @Field(() => Int) id!: number;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@ObjectType('Scope')
export class ScopeNode {
  @Field(() => Int) id!: number;
  @Field(() => String) scope!: string;
}

@ObjectType('Token')
export class TokenNode {
  @Field(() => Int) id!: number;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) expiration!: Date;
  @Field(() => Boolean) valid!: boolean;
}

@ObjectType('AccountValidation')
export class AccountValidationNode {
  @Field(() => String) id!: string;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => Boolean) isValidated!: boolean;
}

@ObjectType('File')
export class FileNode {
  @Field(() => String) id!: string;
  @Field(() => String) filename!: string;
  @Field(() => String) originalName!: string;
  @Field(() => String) mimeType!: string;
  @Field(() => Int) fileSize!: number;
  @Field(() => String, { nullable: true }) extension!: string | null;
  @Field(() => String, { nullable: true }) category!: string | null;
  @Field(() => String, { nullable: true }) description!: string | null;
}

@ObjectType('Image')
export class ImageNode {
  @Field(() => String) id!: string;
  @Field(() => String) filename!: string;
  @Field(() => String) mimeType!: string;
  @Field(() => Int) fileSize!: number;
  @Field(() => Int, { nullable: true }) width!: number | null;
  @Field(() => Int, { nullable: true }) height!: number | null;
  @Field(() => String, { nullable: true }) altText!: string | null;
  @Field(() => String, { nullable: true }) description!: string | null;
}

@ObjectType('Organization')
export class OrganizationNode {
  @Field(() => String) id!: string;
  @Field(() => String) name!: string;
  @Field(() => String, { nullable: true }) description!: string | null;
  @Field(() => String, { nullable: true }) webSite!: string | null;
}

@ObjectType('OrgEmail')
export class OrgEmailNode {
  @Field(() => Int) id!: number;
  @Field(() => String) email!: string;
  @Field(() => String, { nullable: true }) description!: string | null;
  @Field(() => String) orgId!: string;
}

@ObjectType('OrgDomain')
export class OrgDomainNode {
  @Field(() => Int) id!: number;
  @Field(() => String) domainName!: string;
  @Field(() => String) extension!: string;
  @Field(() => String) orgId!: string;
}

@ObjectType('Group')
export class GroupNode {
  @Field(() => Int) id!: number;
  @Field(() => Int) orderGroup!: number;
  @Field(() => String) name!: string;
  @Field(() => String, { nullable: true }) description!: string | null;
  @Field(() => String) orgId!: string;
}

@ObjectType('ConfigParam')
export class ConfigParamNode {
  @Field(() => Int) id!: number;
  @Field(() => String) name!: string;
  @Field(() => String) utility!: string;
}

@ObjectType('OrgEmailUseTo')
export class OrgEmailUseToNode {
  @Field(() => Int) id!: number;
  @Field(() => String) useTo!: string;
  @Field(() => Boolean) isActiv!: boolean;
  @Field(() => Int) emailOrgId!: number;
}

@ObjectType('AppEmailDomain')
export class AppEmailDomainNode {
  @Field(() => Int) id!: number;
  @Field(() => String) domain!: string;
  @Field(() => Boolean) allowed!: boolean;
}

@ObjectType('ChangesTracking')
export class ChangesTrackingNode {
  @Field(() => Int) id!: number;
  @Field(() => GraphQLISODateTime) doneAt!: Date;
  @Field(() => String) modelName!: string;
  @Field(() => String) recordId!: string;
  @Field(() => String) operation!: string;
}

@ObjectType('Todo')
export class TodoNode {
  @Field(() => String) id!: string;
  @Field(() => Int) orderTodo!: number;
  @Field(() => String) title!: string;
  @Field(() => String, { nullable: true }) content!: string | null;
  @Field(() => TodoState) todoState!: TodoState;
  @Field(() => String, { nullable: true }) mainTodoId!: string | null;
}

@ObjectType('UserTodoLink')
export class UserTodoLinkNode {
  @Field(() => String) userId!: string;
  @Field(() => String) todoId!: string;
  @Field(() => Boolean) isAuthor!: boolean;
  @Field(() => Boolean) isAssigned!: boolean;
}

@ObjectType('Task')
export class TaskNode {
  @Field(() => String) id!: string;
  @Field(() => Int) orderTask!: number;
  @Field(() => String) title!: string;
  @Field(() => String, { nullable: true }) content!: string | null;
  @Field(() => TaskState) taskState!: TaskState;
  @Field(() => String, { nullable: true }) mainTaskId!: string | null;
  @Field(() => String, { nullable: true }) todoId!: string | null;
}

@ObjectType('UserTaskLink')
export class UserTaskLinkNode {
  @Field(() => String) userId!: string;
  @Field(() => String) taskId!: string;
  @Field(() => Boolean) isAuthor!: boolean;
  @Field(() => Boolean) isAssigned!: boolean;
}

export const domainModelTypes = [
  PostNode,
  CategoryNode,
  CommentNode,
  UserFollowerLinkNode,
  UserPostLikeLinkNode,
  StoryNode,
  LanguageNode,
  WordNode,
  TranslationNode,
  TagValueNode,
  TagCategoriesNode,
  TagTranslateNode,
  UserNode,
  PhoneNode,
  AddressNode,
  UserSecretNode,
  ProfileNode,
  RefreshTokenNode,
  ApiKeyNode,
  ScopeNode,
  TokenNode,
  AccountValidationNode,
  FileNode,
  ImageNode,
  OrganizationNode,
  OrgEmailNode,
  OrgDomainNode,
  GroupNode,
  ConfigParamNode,
  OrgEmailUseToNode,
  AppEmailDomainNode,
  ChangesTrackingNode,
  TodoNode,
  UserTodoLinkNode,
  TaskNode,
  UserTaskLinkNode,
];
