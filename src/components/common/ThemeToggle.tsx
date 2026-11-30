import ThemePicker from "./ThemePicker";

interface ThemeToggleProps {
  className?: string;
  size?: "sm" | "md";
}

/** Theme switcher for the public navbar: Light / Dim / Dark. */
const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = "", size = "md" }) => (
  <div className={`${size === "sm" ? "w-[7.5rem]" : "w-40"} ${className}`}>
    <ThemePicker compact />
  </div>
);

export default ThemeToggle;
