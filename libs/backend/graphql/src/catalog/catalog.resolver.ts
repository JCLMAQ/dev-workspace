import { Public } from '@workspace/backend-auth';
import { Query, Resolver } from '@nestjs/graphql';
import { PrismaService } from '@workspace/backend-database';
import {
  CategoryNode,
  LanguageNode,
  OrganizationNode,
  PostNode,
  StoryNode,
  TagValueNode,
  WordNode,
} from '../models/domain-models';

const publicContent = { published: true, isPublic: true, deletedAt: null };

@Public(true)
@Resolver()
export class CatalogResolver {
  constructor(private readonly prisma: PrismaService) {}

  @Query(() => [CategoryNode])
  categories() {
    return this.prisma.db.orm.public.Category
      .select('id', 'name', 'orderCategory')
      .where(publicContent)
      .orderBy((category) => category.id.asc())
      .limit(100)
      .all();
  }

  @Query(() => [LanguageNode])
  languages() {
    return this.prisma.db.orm.public.Language
      .select('id', 'code', 'name')
      .orderBy((language) => language.id.asc())
      .limit(100)
      .all();
  }

  @Query(() => [OrganizationNode])
  organizations() {
    return this.prisma.db.orm.public.Organization
      .select('id', 'name', 'description', 'webSite')
      .where(publicContent)
      .orderBy((organization) => organization.id.asc())
      .limit(100)
      .all();
  }

  @Query(() => [PostNode])
  posts() {
    return this.prisma.db.orm.public.Post
      .select('id', 'title', 'content', 'createdAt', 'updatedAt')
      .where(publicContent)
      .orderBy((post) => post.id.asc())
      .limit(100)
      .all();
  }

  @Query(() => [StoryNode])
  stories() {
    return this.prisma.db.orm.public.Story
      .select('id', 'caption', 'createdAt')
      .where(publicContent)
      .orderBy((story) => story.id.asc())
      .limit(100)
      .all();
  }

  @Query(() => [TagValueNode])
  tags() {
    return this.prisma.db.orm.public.TagValue
      .select('id', 'name', 'position', 'color', 'tagCategoriesId', 'mainTagId')
      .where(publicContent)
      .orderBy((tag) => tag.id.asc())
      .limit(100)
      .all();
  }

  @Query(() => [WordNode])
  words() {
    return this.prisma.db.orm.public.Word
      .select('id', 'slug', 'type')
      .where(publicContent)
      .orderBy((word) => word.id.asc())
      .limit(100)
      .all();
  }
}
