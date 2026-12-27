export type PersonLite = {
  id: string;
  slug: string;
  displayName: string;
  avatarKey: string | null;
  user?: { id: string; avatarKey: string | null } | null;
};
