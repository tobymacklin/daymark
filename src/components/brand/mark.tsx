type MarkProps = {
  className?: string;
  title?: string;
};

/** Official daywyn tile: gold sun, cream horizon, on forest green. */
export function DaywynMark({ className, title = "Daywyn" }: MarkProps) {
  return (
    <img
      src="/brand/mark.png"
      alt={title}
      width={128}
      height={128}
      className={className ?? "h-8 w-8"}
    />
  );
}

export function DaywynWordmark({ className }: { className?: string }) {
  return <span className={`font-display font-bold tracking-tight text-action-green ${className ?? ""}`}>daywyn.</span>;
}
