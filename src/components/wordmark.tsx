/**
 * BloodLink Ghana wordmark.
 *
 * Structure is fixed by the brand spec: Pacifico "Blood" + Sora ExtraBold
 * "LINK" (uppercased by CSS) on the main line, then the letterspaced
 * "Ghana" sub-line with its red/gold/green bar (see `.bl-*` in globals.css).
 */
export function Wordmark({
  size = "default",
  dark = false,
  className = "",
}: {
  size?: "sm" | "default" | "lg";
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`bl-wordmark bl-wordmark--${size}${dark ? " bl-wordmark--dark" : ""} ${className}`}
    >
      <span className="bl-main">
        <span className="bl-blood">Blood</span>Link
      </span>
      <span className="bl-sub">Ghana</span>
    </div>
  );
}
