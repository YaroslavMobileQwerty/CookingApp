import { type CommentKind, COMMENTS_PAGE } from '~/domain/community/comments';
import { getConfig } from '~/shared/config/environment';

import { getSupabase } from './client';
import { mockPerson, mockRelation, mockWorld } from './peopleMock';

// Comments, questions and cooked photos on the server (plan 4.4): D1 «Спільнота», D3, D4, F7
// «Показати всім», I1 / I2 «Фото» and B1 «Від друзів». Photos go to `community-media/<me>/…`
// first; the record points at them. Without a project (the development build with mocks) the same
// calls work in memory, so the screens can be tried with no server.

export type CommunityFailure = 'offline' | 'failed';

export class CommunityError extends Error {
  readonly code: CommunityFailure;

  constructor(code: CommunityFailure) {
    super(`Community request failed: ${code}`);
    this.name = 'CommunityError';
    this.code = code;
  }
}

export interface CommentAuthor {
  id: string;
  // Empty for someone who has not given a name yet.
  name: string;
  avatarPath: string | null;
}

export interface CommentRecord {
  id: string;
  author: CommentAuthor;
  body: string;
  photoPath: string | null;
  createdAt: number;
  likesCount: number;
  isLiked: boolean;
}

export interface CommentThread extends CommentRecord {
  kind: CommentKind;
  repliesCount: number;
  hasAnswer: boolean;
}

export interface CommentReply extends CommentRecord {
  isAnswer: boolean;
}

export interface CommentCounts {
  comments: number;
  questions: number;
}

export interface CookedPhoto {
  id: string;
  recipeId: string;
  author: CommentAuthor;
  photoPath: string;
  caption: string;
  createdAt: number;
  likesCount: number;
  isLiked: boolean;
}

// B1 «Від друзів»: a friend's photo of a dish.
export interface FriendCooked {
  photoId: string;
  recipeId: string;
  recipeTitle: string;
  friend: CommentAuthor;
  photoPath: string;
  caption: string;
  createdAt: number;
}

export interface NewComment {
  recipeId: string;
  kind: CommentKind;
  body: string;
  // A photo on the device, uploaded before the record.
  photoUri: string | null;
  replyTo: string | null;
}

const MOCK_DELAY_MS = 300;
const MEDIA_URL_TTL_SEC = 60 * 60;
const PHOTOS_PAGE = 60;
const BUCKET = 'community-media';

const isMock = (): boolean => !getSupabase() && getConfig().appEnv === 'development';
const mockDelay = () => new Promise(resolve => setTimeout(resolve, MOCK_DELAY_MS));

const failureFrom = (error: { message?: string } | Error): CommunityError =>
  /fetch|network/i.test(error.message ?? '')
    ? new CommunityError('offline')
    : new CommunityError('failed');

const client = () => {
  const supabase = getSupabase();
  if (!supabase) throw new CommunityError('failed');
  return supabase;
};

const currentUserId = async (): Promise<string> => {
  const { data } = await client().auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new CommunityError('failed');
  return id;
};

const time = (value: string | null | undefined): number => (value ? Date.parse(value) : 0);
const iso = (value: number | undefined): string | undefined =>
  value === undefined ? undefined : new Date(value).toISOString();

const authorOf = (id: string, name: string | null, avatar: string | null): CommentAuthor => ({
  id,
  name: name ?? '',
  avatarPath: avatar,
});

// Media ------------------------------------------------------------------------------------------

const uploadMedia = async (localUri: string): Promise<string> => {
  const id = await currentUserId();
  let body: ArrayBuffer;
  try {
    body = await (await fetch(localUri)).arrayBuffer();
  } catch {
    throw new CommunityError('failed');
  }
  const path = `${id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await client()
    .storage.from(BUCKET)
    .upload(path, body, { contentType: 'image/jpeg' });
  if (error) throw failureFrom(error);
  return path;
};

// A failure only leaves a stray file behind.
const removeMedia = async (path: string | null): Promise<void> => {
  if (!path || isMock()) return;
  await client().storage.from(BUCKET).remove([path]);
};

// A signed link for a comment or cooked photo; a photo still on the device shows as it is.
export const mediaUrl = async (path: string): Promise<string | null> => {
  if (isMock() || path.startsWith('file:')) return path;
  const { data, error } = await client()
    .storage.from(BUCKET)
    .createSignedUrl(path, MEDIA_URL_TTL_SEC);
  if (error) return null;
  return data.signedUrl;
};

// Mock -------------------------------------------------------------------------------------------

interface MockComment {
  id: string;
  recipeId: string;
  authorId: string;
  parentId: string | null;
  kind: CommentKind;
  body: string;
  photoPath: string | null;
  isAnswer: boolean;
  createdAt: number;
  likes: Set<string>;
}

interface MockPhoto {
  id: string;
  recipeId: string;
  authorId: string;
  photoPath: string;
  caption: string;
  createdAt: number;
  likes: Set<string>;
}

const ME = 'me';
const HOUR_MS = 60 * 60 * 1000;

// «⋯» offers «Видалити» on the person's own records and «Поскаржитись» on everybody else's. The
// mock build writes as `me`.
export const isOwnAuthor = (authorId: string, userId: string | undefined): boolean =>
  authorId === ME || (userId !== undefined && authorId === userId);

let mockComments: MockComment[] = [];
let mockPhotos: MockPhoto[] = [];
const seeded = new Set<string>();
let mockSequence = 0;

const nextMockId = (prefix: string) => {
  mockSequence += 1;
  return `${prefix}-${mockSequence}`;
};

// Every recipe opened in the mock build starts with one comment and one answered question.
const seedRecipe = (recipeId: string) => {
  if (seeded.has(recipeId)) return;
  seeded.add(recipeId);
  const now = Date.now();
  const question = nextMockId('mock-c');
  mockComments.push(
    {
      id: nextMockId('mock-c'),
      recipeId,
      authorId: 'mock-oksana',
      parentId: null,
      kind: 'comment',
      body: 'Готувала вчора — вийшло дуже смачно!',
      photoPath: null,
      isAnswer: false,
      createdAt: now - 5 * HOUR_MS,
      likes: new Set(['mock-maria']),
    },
    {
      id: question,
      recipeId,
      authorId: 'mock-maria',
      parentId: null,
      kind: 'question',
      body: 'Можна замінити вершки на молоко?',
      photoPath: null,
      isAnswer: false,
      createdAt: now - 3 * HOUR_MS,
      likes: new Set(),
    },
    {
      id: nextMockId('mock-c'),
      recipeId,
      authorId: 'mock-oksana',
      parentId: question,
      kind: 'question',
      body: 'Можна, тільки соус буде рідшим.',
      photoPath: null,
      isAnswer: false,
      createdAt: now - 2 * HOUR_MS,
      likes: new Set(),
    },
  );
};

const mockAuthor = (id: string): CommentAuthor | null => {
  if (id === ME) {
    const me = mockWorld().me;
    return { id: ME, name: me.name, avatarPath: me.avatarPath };
  }
  const person = mockPerson(id);
  return person ? { id, name: person.name, avatarPath: person.avatarPath } : null;
};

const visibleMock = (comment: MockComment) => mockAuthor(comment.authorId) !== null;

const mockRecord = (comment: MockComment, author: CommentAuthor): CommentRecord => ({
  id: comment.id,
  author,
  body: comment.body,
  photoPath: comment.photoPath,
  createdAt: comment.createdAt,
  likesCount: comment.likes.size,
  isLiked: comment.likes.has(ME),
});

// Tests start every case from nothing.
export const resetCommentsMock = () => {
  mockComments = [];
  mockPhotos = [];
  seeded.clear();
  mockSequence = 0;
};

// Comments ---------------------------------------------------------------------------------------

export const listComments = async (
  recipeId: string,
  kind: CommentKind,
  before?: number,
): Promise<CommentThread[]> => {
  if (isMock()) {
    await mockDelay();
    seedRecipe(recipeId);
    return mockComments
      .filter(
        comment =>
          comment.recipeId === recipeId &&
          comment.kind === kind &&
          comment.parentId === null &&
          visibleMock(comment) &&
          (before === undefined || comment.createdAt < before),
      )
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, COMMENTS_PAGE)
      .map(comment => {
        const replies = mockComments.filter(
          reply => reply.parentId === comment.id && visibleMock(reply),
        );
        return {
          ...mockRecord(comment, mockAuthor(comment.authorId) as CommentAuthor),
          kind: comment.kind,
          repliesCount: replies.length,
          hasAnswer: replies.some(reply => reply.isAnswer),
        };
      });
  }
  const { data, error } = await client().rpc('list_comments', {
    target_recipe: recipeId,
    comment_kind: kind,
    before_at: iso(before),
    page_size: COMMENTS_PAGE,
  });
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    id: row.id,
    author: authorOf(row.author_id, row.author_name, row.author_avatar),
    kind: row.kind === 'question' ? 'question' : 'comment',
    body: row.body,
    photoPath: row.photo_path,
    createdAt: time(row.created_at),
    likesCount: row.likes_count,
    isLiked: row.is_liked,
    repliesCount: row.replies_count,
    hasAnswer: row.has_answer,
  }));
};

export const listReplies = async (threadId: string): Promise<CommentReply[]> => {
  if (isMock()) {
    await mockDelay();
    return mockComments
      .filter(reply => reply.parentId === threadId && visibleMock(reply))
      .sort((a, b) => (a.isAnswer === b.isAnswer ? a.createdAt - b.createdAt : a.isAnswer ? -1 : 1))
      .map(reply => ({
        ...mockRecord(reply, mockAuthor(reply.authorId) as CommentAuthor),
        isAnswer: reply.isAnswer,
      }));
  }
  const { data, error } = await client().rpc('list_replies', { thread: threadId });
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    id: row.id,
    author: authorOf(row.author_id, row.author_name, row.author_avatar),
    body: row.body,
    photoPath: row.photo_path,
    createdAt: time(row.created_at),
    likesCount: row.likes_count,
    isLiked: row.is_liked,
    isAnswer: row.is_answer,
  }));
};

export const getCommentCounts = async (recipeId: string): Promise<CommentCounts> => {
  if (isMock()) {
    await mockDelay();
    seedRecipe(recipeId);
    const visible = mockComments.filter(
      comment => comment.recipeId === recipeId && visibleMock(comment),
    );
    return {
      comments: visible.filter(comment => comment.kind === 'comment').length,
      questions: visible.filter(comment => comment.kind === 'question').length,
    };
  }
  const { data, error } = await client().rpc('comment_counts', { target_recipe: recipeId });
  if (error) throw failureFrom(error);
  const row = data?.[0];
  return { comments: row?.comments ?? 0, questions: row?.questions ?? 0 };
};

// D3 «Надіслати». Returns the new record's id.
export const postComment = async (input: NewComment): Promise<string> => {
  const body = input.body.trim();
  if (isMock()) {
    await mockDelay();
    const parent = input.replyTo
      ? mockComments.find(comment => comment.id === input.replyTo)
      : undefined;
    const id = nextMockId('mock-c');
    mockComments.push({
      id,
      recipeId: input.recipeId,
      authorId: ME,
      parentId: input.replyTo,
      kind: parent?.kind ?? input.kind,
      body,
      photoPath: input.photoUri,
      isAnswer: false,
      createdAt: Date.now(),
      likes: new Set(),
    });
    return id;
  }
  const photoPath = input.photoUri ? await uploadMedia(input.photoUri) : null;
  const { data, error } = await client().rpc('post_comment', {
    target_recipe: input.recipeId,
    comment_kind: input.kind,
    comment_body: body,
    ...(photoPath ? { comment_photo: photoPath } : {}),
    ...(input.replyTo ? { reply_to: input.replyTo } : {}),
  });
  if (error) {
    await removeMedia(photoPath).catch(() => undefined);
    throw failureFrom(error);
  }
  return data;
};

// D3 «⋯ → Видалити»: the replies go with it.
export const deleteComment = async (id: string, photoPath: string | null): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    mockComments = mockComments.filter(comment => comment.id !== id && comment.parentId !== id);
    return;
  }
  const { error } = await client().from('comments').delete().eq('id', id);
  if (error) throw failureFrom(error);
  await removeMedia(photoPath).catch(() => undefined);
};

export const setCommentLike = async (id: string, liked: boolean): Promise<number> => {
  if (isMock()) {
    await mockDelay();
    const comment = mockComments.find(item => item.id === id);
    if (!comment) throw new CommunityError('failed');
    if (liked) comment.likes.add(ME);
    else comment.likes.delete(ME);
    return comment.likes.size;
  }
  const { data, error } = await client().rpc('set_comment_like', { target: id, liked });
  if (error) throw failureFrom(error);
  return data;
};

// D3 «Позначити відповіддю»: one answer per thread.
export const markAnswer = async (id: string, marked: boolean): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    const reply = mockComments.find(item => item.id === id);
    if (!reply) throw new CommunityError('failed');
    if (marked) {
      mockComments.forEach(item => {
        if (item.parentId === reply.parentId) item.isAnswer = false;
      });
    }
    reply.isAnswer = marked;
    return;
  }
  const { error } = await client().rpc('mark_question_answer', { target: id, marked });
  if (error) throw failureFrom(error);
};

// Cooked photos ----------------------------------------------------------------------------------

const mockCookedPhoto = (photo: MockPhoto): CookedPhoto | null => {
  const author = mockAuthor(photo.authorId);
  if (!author) return null;
  return {
    id: photo.id,
    recipeId: photo.recipeId,
    author,
    photoPath: photo.photoPath,
    caption: photo.caption,
    createdAt: photo.createdAt,
    likesCount: photo.likes.size,
    isLiked: photo.likes.has(ME),
  };
};

// D4 and the D1 strip by recipe; I1 / I2 «Фото» by person (`me` for mine).
export const listCookedPhotos = async (
  target: { recipeId: string } | { authorId: string },
): Promise<CookedPhoto[]> => {
  if (isMock()) {
    await mockDelay();
    return mockPhotos
      .filter(photo =>
        'recipeId' in target
          ? photo.recipeId === target.recipeId
          : photo.authorId === target.authorId,
      )
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(mockCookedPhoto)
      .filter((photo): photo is CookedPhoto => photo !== null);
  }
  const authorId =
    'authorId' in target
      ? target.authorId === ME
        ? await currentUserId()
        : target.authorId
      : undefined;
  const { data, error } = await client().rpc('list_cooked_photos', {
    ...('recipeId' in target ? { target_recipe: target.recipeId } : {}),
    ...(authorId ? { target_author: authorId } : {}),
    page_size: PHOTOS_PAGE,
  });
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    id: row.id,
    recipeId: row.recipe_id,
    author: authorOf(row.author_id, row.author_name, row.author_avatar),
    photoPath: row.photo_path,
    caption: row.caption,
    createdAt: time(row.created_at),
    likesCount: row.likes_count,
    isLiked: row.is_liked,
  }));
};

// D4 «Опублікувати» and F7 «Показати всім». Returns the new photo's id.
export const postCookedPhoto = async (input: {
  recipeId: string;
  photoUri: string;
  caption: string;
}): Promise<string> => {
  const caption = input.caption.trim();
  if (isMock()) {
    await mockDelay();
    const id = nextMockId('mock-p');
    mockPhotos.push({
      id,
      recipeId: input.recipeId,
      authorId: ME,
      photoPath: input.photoUri,
      caption,
      createdAt: Date.now(),
      likes: new Set(),
    });
    return id;
  }
  const photoPath = await uploadMedia(input.photoUri);
  const { data, error } = await client().rpc('post_cooked_photo', {
    target_recipe: input.recipeId,
    photo: photoPath,
    photo_caption: caption,
  });
  if (error) {
    await removeMedia(photoPath).catch(() => undefined);
    throw failureFrom(error);
  }
  return data;
};

export const deleteCookedPhoto = async (id: string, photoPath: string): Promise<void> => {
  if (isMock()) {
    await mockDelay();
    mockPhotos = mockPhotos.filter(photo => photo.id !== id);
    return;
  }
  const { error } = await client().from('cooked_photos').delete().eq('id', id);
  if (error) throw failureFrom(error);
  await removeMedia(photoPath).catch(() => undefined);
};

export const setCookedPhotoLike = async (id: string, liked: boolean): Promise<number> => {
  if (isMock()) {
    await mockDelay();
    const photo = mockPhotos.find(item => item.id === id);
    if (!photo) throw new CommunityError('failed');
    if (liked) photo.likes.add(ME);
    else photo.likes.delete(ME);
    return photo.likes.size;
  }
  const { data, error } = await client().rpc('set_cooked_photo_like', { target: id, liked });
  if (error) throw failureFrom(error);
  return data;
};

// B1 «Від друзів» ---------------------------------------------------------------------------------

export const listFriendsCooked = async (): Promise<FriendCooked[]> => {
  if (isMock()) {
    await mockDelay();
    return mockPhotos
      .filter(photo => mockRelation(photo.authorId) === 'friends')
      .sort((a, b) => b.createdAt - a.createdAt)
      .flatMap(photo => {
        const friend = mockAuthor(photo.authorId);
        return friend
          ? [
              {
                photoId: photo.id,
                recipeId: photo.recipeId,
                recipeTitle: '',
                friend,
                photoPath: photo.photoPath,
                caption: photo.caption,
                createdAt: photo.createdAt,
              },
            ]
          : [];
      });
  }
  const { data, error } = await client().rpc('friends_feed', {});
  if (error) throw failureFrom(error);
  return (data ?? []).map(row => ({
    photoId: row.photo_id,
    recipeId: row.recipe_id,
    recipeTitle: row.recipe_title,
    friend: authorOf(row.friend_id, row.friend_name, row.friend_avatar),
    photoPath: row.photo_path,
    caption: row.caption,
    createdAt: time(row.created_at),
  }));
};
