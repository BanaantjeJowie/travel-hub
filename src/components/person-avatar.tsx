type PersonAvatarProps = {
  person: { displayName: string; user?: { id: string; avatarKey: string | null } | null };
  className?: string;
};

/**
 * Shows the profile picture of the account linked to a person.
 * People without a linked account (or whose account has no picture) show nothing.
 */
export function PersonAvatar({ person, className = "" }: PersonAvatarProps) {
  const user = person.user;
  if (!user || !user.avatarKey) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/users/${user.id}/avatar/file`}
      alt={person.displayName}
      className={`shrink-0 rounded-full object-cover ${className}`}
    />
  );
}
