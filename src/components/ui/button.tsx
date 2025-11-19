
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils.ts";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded text-[11px] font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[#0C8CE9] text-white hover:bg-[#0A7BC9]",
        secondary: "bg-[#444] text-white hover:bg-[#555]",
        ghost: "hover:bg-[#383838] text-[#E0E0E0]",
        outline: "border border-[#444] bg-transparent hover:bg-[#333]",
        destructive: "bg-[#F24822] text-white hover:bg-[#D13015]",
      },
      size: {
        default: "h-7 px-3 py-1",
        sm: "h-6 rounded px-2",
        icon: "h-7 w-7",
        xs: "h-5 w-5 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
