import type { components } from './schema';

type Schemas = components['schemas'];

/** Helper that keeps schema keys and enums linked to OpenAPI while treating non-nullable response fields as present. */
type StrictDto<T> = {
  [K in keyof T]-?: T[K];
};

/** User authorization role. */
export type Role = NonNullable<Schemas['UserDto']['role']>;
/** Recipe difficulty level. */
export type Difficulty = NonNullable<Schemas['RecipeSummaryDto']['difficulty']>;
/** Supported measurement unit for recipe ingredients. */
export type IngredientUnit = NonNullable<Schemas['RecipeIngredientDto']['unit']>;
/** Sort order options for recipe listings. */
export type RecipeSort = 'NEWEST' | 'MOST_STARRED' | 'FASTEST' | 'TITLE_ASC';
/** Combinator used when filtering recipes by multiple tags. */
export type TagMatchMode = 'AND' | 'OR';

/** Authenticated user profile returned by session and profile endpoints. */
export type UserDto = StrictDto<Schemas['UserDto']>;
/** Publicly visible subset of a user profile. */
export type PublicUserDto = StrictDto<Schemas['PublicUserDto']>;
/** User record with status and recipe count shown in the admin panel. */
export type AdminUserDto = StrictDto<Schemas['AdminUserDto']>;

/** Recipe category with slug and recipe usage count. */
export type CategoryDto = StrictDto<Schemas['CategoryDto']>;
/** Recipe tag with slug and recipe usage count. */
export type TagDto = StrictDto<Schemas['TagDto']>;

/** Compact category reference embedded in recipe DTOs. */
export type RecipeCategoryRef = StrictDto<Schemas['RecipeCategoryRef']>;
/** Compact tag reference embedded in recipe DTOs. */
export type RecipeTagRef = StrictDto<Schemas['RecipeTagRef']>;
/** Compact author reference embedded in recipe DTOs. */
export type RecipeAuthorRef = StrictDto<Schemas['RecipeAuthorRef']>;
/** Reference to the original recipe when a recipe was forked. */
export type ForkedFromRef = StrictDto<Schemas['ForkedFromRef']>;
/** Single ingredient row belonging to a recipe. */
export type RecipeIngredientDto = StrictDto<Schemas['RecipeIngredientDto']>;
/** Single preparation step node with its prerequisite step numbers. */
export type RecipeStepDto = StrictDto<Schemas['RecipeStepDto']>;

/** Summary representation of a recipe used in lists and cards. */
export type RecipeSummaryDto = Omit<
  StrictDto<Schemas['RecipeSummaryDto']>,
  'category' | 'tags' | 'author'
> & {
  category: RecipeCategoryRef;
  tags: RecipeTagRef[];
  author: RecipeAuthorRef;
};

/** Full representation of a recipe including ingredients, steps, and fork origin. */
export type RecipeDetailDto = Omit<
  StrictDto<Schemas['RecipeDetailDto']>,
  'category' | 'tags' | 'author' | 'forkedFrom' | 'ingredients' | 'steps'
> & {
  category: RecipeCategoryRef;
  tags: RecipeTagRef[];
  author: RecipeAuthorRef;
  forkedFrom: ForkedFromRef | null;
  ingredients: RecipeIngredientDto[];
  steps: RecipeStepDto[];
};

/** Generic paginated list envelope returned by collection endpoints. */
export type PageResponse<T> = {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

/** Updated star state and total count returned after starring or unstarring. */
export type StarStatusResponse = StrictDto<Schemas['StarStatusResponse']>;
/** Response returned after uploading a recipe cover image. */
export type RecipeImageResponse = StrictDto<Schemas['RecipeImageResponse']>;

/** Request payload for new account registration. */
export type RegisterRequest = Schemas['RegisterRequest'];
/** Request payload for user sign-in. */
export type LoginRequest = Schemas['LoginRequest'];
/** Request payload for updating the current user's profile or password. */
export type UpdateProfileRequest = Schemas['UpdateProfileRequest'];
/** Request payload for creating or updating a recipe. */
export type RecipeCreateUpdateRequest = Schemas['RecipeCreateUpdateRequest'];
/** Ingredient entry within a recipe create/update payload. */
export type RecipeIngredientRequest = Schemas['RecipeIngredientRequest'];
/** Preparation step entry within a recipe create/update payload. */
export type RecipeStepRequest = Schemas['RecipeStepRequest'];

/** RFC 7807 error response shape with optional per-field validation messages. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  fieldErrors?: Record<string, string>;
}
