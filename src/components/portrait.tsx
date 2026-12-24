/** The author's picture, in stained glass. It is round and see-through between the panes. */
export const Portrait = ({ src, alt, className, eager }: { src: string; alt: string; className?: string; eager?: boolean }) => (
  <img src={src} alt={alt} width={840} height={840} className={className} loading={eager ? "eager" : "lazy"} decoding="async" />
);
