interface StillProps {
  src: string;
  alt: string;
}

/** A picture of the scene, for visitors who don't get the 3D version. */
const Still = ({ src, alt }: StillProps) => (
  <img
    src={src}
    alt={alt}
    width={1200}
    height={750}
    loading="lazy"
    decoding="async"
    className="rise mb-6 h-auto w-full rounded-2xl live:hidden"
  />
);

export default Still;
