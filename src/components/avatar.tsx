export function Avatar({
  userId,
  name,
  hasAvatar,
  size = 36,
  className = "",
}: {
  userId: string;
  name: string;
  hasAvatar: boolean;
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size };
  if (hasAvatar) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`/api/users/${userId}/avatar/file`}
        alt={name}
        style={style}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      style={{ ...style, fontSize: Math.max(11, Math.round(size * 0.4)) }}
      className={`flex shrink-0 items-center justify-center rounded-full bg-signal/15 font-semibold text-signal ${className}`}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
