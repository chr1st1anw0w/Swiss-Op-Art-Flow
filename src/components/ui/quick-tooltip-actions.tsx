
"use client";

// import Link from "next/link"; // Removed: Not a Next.js project
import { MessageCircle, PersonStanding, User, Users } from "lucide-react";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "./tooltip.tsx";
// FIX: Import cn and buttonVariants to manually style a standard button element.
import { buttonVariants } from "./button.tsx";
import { cn } from "../../lib/utils.ts";
import { useState } from "react";
import React from "react"; // Explicitly import React

const TickerOptions = [
  {
    icon: <MessageCircle className="h-4 w-4" />,
    tooltip: "Chat",
    action: (ticker: string) => console.log(`Navigating to ${ticker} Chat`), // Replaced href with action
  },
  {
    icon: <PersonStanding className="h-4 w-4" />,
    tooltip: "Persona",
    action: (ticker: string) => console.log(`Navigating to ${ticker} Persona`),
  },
  {
    icon: <Users className="h-4 w-4" />,
    tooltip: "Competitors",
    action: (ticker: string) => console.log(`Navigating to ${ticker} Competitors`),
  },
];

export function QuickTickerOptions({ ticker }: { ticker: string }) {
  return (
    <div className="flex gap-2 justify-center items-center text-foreground border bg-background rounded-xl px-2 py-1.5">
      {TickerOptions.map((option) => (
        <TickerOptionPil
          key={option.tooltip}
          icon={option.icon}
          tooltip={option.tooltip}
          action={option.action} // Pass action instead of href
          ticker={ticker}
        />
      ))}
    </div>
  );
}

interface TickerOptionPilProps {
  icon: React.ReactNode;
  tooltip: string;
  action: (ticker: string) => void;
  ticker: string;
}

const TickerOptionPil: React.FC<TickerOptionPilProps> = ({ // Changed function to const and added React.FC type
  icon,
  tooltip,
  action, // Renamed href to action
  ticker,
}) => {
  return (
    <button // Changed from Link to button
      onClick={() => action(ticker)} // Use onClick with action
      className="p-1 group hover:bg-muted-foreground/10 rounded-full cursor-pointer flex flex-col items-center justify-center relative" // Added relative for tooltip positioning
    >
      {icon}
      {/* Custom tooltip text positioned relative to the button */}
      <p className="text-xs absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-popover px-1 py-0.5 rounded-md text-center border">
        {tooltip}
      </p>
    </button>
  );
};

export const Component = ()=> {
  const [ticker, setTicker] = useState("AAPL"); // This useState is for demo purposes, can be removed if not needed for dynamic ticker
  return (
    <div className="flex w-full justify-center items-center h-full"> {/* Adjusted height for flexible placement */}
      <TooltipProvider>
        <Tooltip key={ticker} delayDuration={200}> {/* Reduced delay for better UX */}
          {/* FIX: Replaced the custom Button component with a standard button to resolve the 'asChild' type error. */}
          <TooltipTrigger asChild>
            <button className={cn(buttonVariants({ variant: "outline", size: "icon" }), "rounded-full")}>
              <User className={"size-4"} />
            </button>
          </TooltipTrigger>
          <TooltipContent
            side="right"
            sideOffset={0}
            align="center"
            className="p-0 bg-popover rounded-xl ml-1"
          >
            <QuickTickerOptions ticker={ticker} />
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}