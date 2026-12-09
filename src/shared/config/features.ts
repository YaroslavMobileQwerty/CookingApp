export interface Features {
  // Comments and questions, photos of cooked dishes, friends, other people's profiles and the
  // notifications feed. Off for the first release (owner decision 08.12.2026): the code stays,
  // and every way into it checks this flag.
  community: boolean;
}

export const FEATURES: Features = {
  community: false,
};

// The routes of the community, as the root layout names them. Closed while it is off: a link to
// one of them lands on B1.
export const COMMUNITY_ROUTES = [
  'friends',
  'notifications',
  'user/[id]',
  'recipe/[id]/comments',
  'recipe/[id]/photos',
] as const;
