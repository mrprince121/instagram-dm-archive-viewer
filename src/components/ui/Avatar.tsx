import React, { useState } from "react";

interface AvatarProps {
  src?: string;
  alt: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const GRADIENTS = [
  "from-pink-500 to-rose-500",
  "from-purple-500 to-indigo-500",
  "from-blue-500 to-cyan-500",
  "from-teal-400 to-emerald-500",
  "from-orange-400 to-amber-500",
  "from-indigo-500 to-violet-600",
  "from-fuchsia-500 to-pink-600",
];

function getGradient(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

export function Avatar({ src, alt, size = "md", className = "" }: AvatarProps) {
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-11 h-11 text-sm",
    lg: "w-14 h-14 text-base",
    xl: "w-20 h-20 text-xl",
  };

  const cleanAlt = (alt || "User").trim();
  const words = cleanAlt.split(/\s+/);
  const initials =
    words.length > 1
      ? (words[0][0] + words[1][0]).toUpperCase()
      : cleanAlt.slice(0, 2).toUpperCase();

  const gradientClass = getGradient(cleanAlt);

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden flex items-center justify-center font-bold text-white shadow-xs ${sizeClasses[size]} ${className}`}
    >
      {src && !hasError ? (
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-cover"
          onError={() => setHasError(true)}
          loading="lazy"
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-tr ${gradientClass} flex items-center justify-center select-none`}
        >
          <span>{initials}</span>
        </div>
      )}
    </div>
  );
}
