interface Props {
  width?: string;
  height?: string;
  radius?: string;
  style?: React.CSSProperties;
  className?: string;
}

export function Skeleton({ width = '100%', height = '14px', radius = '6px', style, className }: Props) {
  return (
    <span
      className={`skeleton ${className ?? ''}`}
      style={{ width, height, borderRadius: radius, display: 'block', ...style }}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-card-header">
        <Skeleton width="44px" height="44px" radius="12px" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Skeleton width="55%" height="13px" />
          <Skeleton width="38%" height="10px" />
        </div>
      </div>
      <Skeleton height="11px" />
      <Skeleton width="82%" height="11px" />
      <Skeleton width="65%" height="11px" />
    </div>
  );
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  const widths = ['100%', '88%', '72%', '95%', '60%'];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={widths[i % widths.length]} height="12px" />
      ))}
    </div>
  );
}
