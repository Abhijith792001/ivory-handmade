"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface SmartImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  aspectRatio?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  containerClassName?: string;
  fill?: boolean;
}

export function SmartImage({
  src,
  alt,
  width,
  height,
  aspectRatio,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
  priority = false,
  className,
  containerClassName,
  fill = false,
  style,
  ...rest
}: SmartImageProps) {
  const [loaded, setLoaded] = useState(false);

  // Check if this is a local relative image in /images/
  const isLocalImage =
    typeof src === "string" &&
    src.startsWith("/images/") &&
    !src.includes("-640.webp") &&
    !src.includes("-1080.webp") &&
    !src.includes("-1600.webp");

  let webpSrcSet: string | undefined = undefined;

  if (isLocalImage) {
    const extMatch = src.match(/\.[a-zA-Z0-9]+$/);
    if (extMatch) {
      const base = src.slice(0, extMatch.index);
      webpSrcSet = `${base}-640.webp 640w, ${base}-1080.webp 1080w, ${base}-1600.webp 1600w`;
    }
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-cream/70 transition-colors duration-300",
        fill ? "absolute inset-0 h-full w-full" : "h-full w-full",
        containerClassName
      )}
      style={{
        aspectRatio: !fill ? aspectRatio || (width && height ? `${width}/${height}` : undefined) : undefined,
      }}
    >
      <picture>
        {webpSrcSet && <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          onLoad={() => setLoaded(true)}
          className={cn(
            "h-full w-full object-cover transition-opacity duration-500",
            loaded ? "opacity-100" : "opacity-0",
            className
          )}
          style={style}
          {...rest}
        />
      </picture>
    </div>
  );
}
