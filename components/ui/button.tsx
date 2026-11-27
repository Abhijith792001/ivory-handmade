import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-sans text-[13px] font-medium uppercase tracking-[0.1em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-sage text-on-sage shadow-soft hover:bg-sage-hover hover:shadow-lift",
        outline: "border border-border bg-surface text-text hover:border-sage hover:bg-ivory",
        ghost: "text-text hover:bg-ivory",
        soft: "bg-ivory text-text hover:bg-ivory-deep",
        brown: "bg-text text-surface shadow-soft hover:bg-text/90",
        link: "text-sage underline underline-offset-4 hover:text-sage-hover normal-case tracking-normal text-[16px]",
        destructive: "bg-terracotta text-white hover:bg-terracotta/90",
      },
      size: {
        default: "h-11 px-6",
        sm: "h-9 px-4 text-[12px]",
        lg: "h-12 px-8 text-[14px]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
