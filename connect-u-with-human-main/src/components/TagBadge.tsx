import { cn } from "@/lib/utils";

interface TagBadgeProps {
  children: React.ReactNode;
  variant?: "default" | "primary" | "secondary" | "sage";
  className?: string;
}

const TagBadge = ({ children, variant = "default", className }: TagBadgeProps) => {
  const variants = {
    default: "bg-muted text-muted-foreground",
    primary: "gradient-primary text-primary-foreground",
    secondary: "bg-secondary text-secondary-foreground",
    sage: "bg-sage/30 text-sage-foreground",
  };

  return (
    <span className={cn(
      "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium",
      variants[variant],
      className
    )}>
      {children}
    </span>
  );
};

export default TagBadge;
