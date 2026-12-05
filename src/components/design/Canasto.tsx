type CanastoProps = {
  variant?: "happy" | "encouraging";
  size?: "sm" | "md" | "lg";
  className?: string;
};

export default function Canasto({ variant = "happy", size = "md", className = "" }: CanastoProps) {
  const moodClass = variant === "happy" ? "canasto-happy" : "canasto-encouraging";
  const eyeClass = variant === "happy" ? "canasto-eye-happy" : "canasto-eye-encouraging";
  const mouthClass = variant === "happy" ? "canasto-mouth-happy" : "canasto-mouth-encouraging";

  return (
    <span className={`canasto canasto-${size} ${moodClass} ${className}`} aria-hidden="true">
      <span className="canasto-eyes">
        <span className={eyeClass} />
        <span className={eyeClass} />
      </span>
      <span className={mouthClass} />
    </span>
  );
}
