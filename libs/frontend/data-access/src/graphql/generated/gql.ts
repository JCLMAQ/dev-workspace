/* eslint-disable */
import * as types from './graphql';
import { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "query Projects {\n  projects {\n    id\n    name\n    owner {\n      id\n      email\n    }\n  }\n}\n\nmutation CreateProject($name: String!) {\n  createProject(name: $name) {\n    id\n    name\n    owner {\n      id\n      email\n    }\n  }\n}": typeof types.ProjectsDocument,
    "fragment AdminUserFields on AdminUser {\n  id\n  name\n  email\n}\n\nquery Users($offset: Int = 0) {\n  users(offset: $offset) {\n    ...AdminUserFields\n  }\n}\n\nquery User($id: String!) {\n  user(id: $id) {\n    ...AdminUserFields\n  }\n}\n\nmutation CreateUser($input: CreateUserInput!) {\n  createUser(input: $input) {\n    ...AdminUserFields\n  }\n}\n\nmutation UpdateUser($id: String!, $input: UpdateUserInput!) {\n  updateUser(id: $id, input: $input) {\n    ...AdminUserFields\n  }\n}\n\nmutation DeleteUser($id: String!) {\n  deleteUser(id: $id)\n}": typeof types.AdminUserFieldsFragmentDoc,
};
const documents: Documents = {
    "query Projects {\n  projects {\n    id\n    name\n    owner {\n      id\n      email\n    }\n  }\n}\n\nmutation CreateProject($name: String!) {\n  createProject(name: $name) {\n    id\n    name\n    owner {\n      id\n      email\n    }\n  }\n}": types.ProjectsDocument,
    "fragment AdminUserFields on AdminUser {\n  id\n  name\n  email\n}\n\nquery Users($offset: Int = 0) {\n  users(offset: $offset) {\n    ...AdminUserFields\n  }\n}\n\nquery User($id: String!) {\n  user(id: $id) {\n    ...AdminUserFields\n  }\n}\n\nmutation CreateUser($input: CreateUserInput!) {\n  createUser(input: $input) {\n    ...AdminUserFields\n  }\n}\n\nmutation UpdateUser($id: String!, $input: UpdateUserInput!) {\n  updateUser(id: $id, input: $input) {\n    ...AdminUserFields\n  }\n}\n\nmutation DeleteUser($id: String!) {\n  deleteUser(id: $id)\n}": types.AdminUserFieldsFragmentDoc,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query Projects {\n  projects {\n    id\n    name\n    owner {\n      id\n      email\n    }\n  }\n}\n\nmutation CreateProject($name: String!) {\n  createProject(name: $name) {\n    id\n    name\n    owner {\n      id\n      email\n    }\n  }\n}"): (typeof documents)["query Projects {\n  projects {\n    id\n    name\n    owner {\n      id\n      email\n    }\n  }\n}\n\nmutation CreateProject($name: String!) {\n  createProject(name: $name) {\n    id\n    name\n    owner {\n      id\n      email\n    }\n  }\n}"];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "fragment AdminUserFields on AdminUser {\n  id\n  name\n  email\n}\n\nquery Users($offset: Int = 0) {\n  users(offset: $offset) {\n    ...AdminUserFields\n  }\n}\n\nquery User($id: String!) {\n  user(id: $id) {\n    ...AdminUserFields\n  }\n}\n\nmutation CreateUser($input: CreateUserInput!) {\n  createUser(input: $input) {\n    ...AdminUserFields\n  }\n}\n\nmutation UpdateUser($id: String!, $input: UpdateUserInput!) {\n  updateUser(id: $id, input: $input) {\n    ...AdminUserFields\n  }\n}\n\nmutation DeleteUser($id: String!) {\n  deleteUser(id: $id)\n}"): (typeof documents)["fragment AdminUserFields on AdminUser {\n  id\n  name\n  email\n}\n\nquery Users($offset: Int = 0) {\n  users(offset: $offset) {\n    ...AdminUserFields\n  }\n}\n\nquery User($id: String!) {\n  user(id: $id) {\n    ...AdminUserFields\n  }\n}\n\nmutation CreateUser($input: CreateUserInput!) {\n  createUser(input: $input) {\n    ...AdminUserFields\n  }\n}\n\nmutation UpdateUser($id: String!, $input: UpdateUserInput!) {\n  updateUser(id: $id, input: $input) {\n    ...AdminUserFields\n  }\n}\n\nmutation DeleteUser($id: String!) {\n  deleteUser(id: $id)\n}"];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;