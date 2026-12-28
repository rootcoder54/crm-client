"use client";
import { VariantProps } from "class-variance-authority";
import { Button, buttonVariants } from "../ui/button";
import { SidebarTrigger } from "../ui/sidebar";
import { Separator } from "../ui/separator";
import Link from "next/link";
import { Home } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

interface HeaderProps {
  chemins?: { title: string; url: string }[];
  action?:
    | {
        label: string;
        icon?: React.ReactNode;
        url: string;
        variantbtn: VariantProps<typeof buttonVariants>["variant"];
        hide?: boolean;
        target?: boolean;
      }[]
    | React.ReactNode[];
  selectionControls?: React.ReactNode;
}

function Header({ chemins, action, selectionControls }: HeaderProps) {
  const ismobile = useIsMobile();
  return (
    <header className="flex sticky top-0 z-35 bg-background/5 backdrop-blur-sm h-(--header-height) shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <div className="flex items-center gap-2">
          {ismobile ? (
            <>
              <SidebarTrigger className="-ml-1" />
              <Separator
                orientation="vertical"
                className="mx-2 data-[orientation=vertical]:h-4"
              />
            </>
          ) : (
            <>
              <Link href={`/`}>
                <Home className="-ml-1" />
              </Link>
              <Separator
                orientation="vertical"
                className="mx-2 data-[orientation=vertical]:h-4"
              />
            </>
          )}
        </div>
        {chemins ? (
          chemins.map((chemin, index) => (
            <div key={index} className="flex items-center gap-2">
              {chemin.url === "#" ? (
                <h1>{chemin.title}</h1>
              ) : (
                <Link href={chemin.url}>
                  <h1 className="text-base font-medium">{chemin.title}</h1>
                </Link>
              )}
              {index < chemins.length - 1 && (
                <Separator
                  orientation="vertical"
                  className="mx-2 data-[orientation=vertical]:h-4"
                />
              )}
            </div>
          ))
        ) : (
          <>
            <h1 className="text-base font-medium">Test</h1>
          </>
        )}

        <div className="ml-auto flex items-center gap-2">
          {action && (
            <div className="flex items-center gap-2">
              {action.map((act, index) =>
                typeof act === "object" &&
                act !== null &&
                "label" in act &&
                "url" in act ? (
                  <Button
                    key={index}
                    variant={act.variantbtn}
                    asChild
                    size="sm"
                    className={cn(act.hide && "hidden")}
                  >
                    <Link
                      href={act.url}
                      target={act.target ? "_blank" : "_self"}
                      className="dark:text-foreground"
                    >
                      {act.icon}
                      <span className="sr-only sm:not-sr-only">
                        {act.label}
                      </span>
                    </Link>
                  </Button>
                ) : (
                  act
                ),
              )}
            </div>
          )}

          {selectionControls}
        </div>
      </div>
    </header>
  );
}

export default Header;
