type SpriteIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export function Art({ sprite = 0, mount = false, className = '' }: { sprite?: SpriteIndex; mount?: boolean; className?: string }) {
  const x = (sprite % 4) * 33.3333;
  const y = Math.floor(sprite / 4) * 50;
  return (
    <span
      aria-hidden="true"
      className={`art${mount ? ' art--mount' : ''}${className ? ` ${className}` : ''}`}
      style={{ ['--pos' as string]: `${x.toFixed(4)}% ${y}%` }}
    />
  );
}
