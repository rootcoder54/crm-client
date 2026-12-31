"use client";

import * as React from "react";
import {
  AlignLeft,
  AppWindow,
  BookDashed,
  Copyright,
  FileArchive,
  FileChartPie,
  Home,
  MessageCircleQuestion,
  Trash2,
  Users,
  UserSquareIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarHeader,
  SidebarFooter,
  SidebarContent,
} from "@/components/ui/sidebar";
import { UserButton } from "@/components/sidebar/userButton";
import { NavItems } from "./navItems";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getNumberOfDraftRequetes } from "@/services/requete.service";
import { usePermission } from "@/hooks/use-permission";
import { useQuery } from "@tanstack/react-query";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const canReadTrash = usePermission("/corbeille", "read");
  const canReadRequests = usePermission("/requete", "read");
  const { data: draftCount } = useQuery({
    queryKey: ["draft-count", pathname],
    queryFn: () => getNumberOfDraftRequetes(),
    enabled: canReadRequests,
    gcTime: 0,
    retry: false,
  });
  const data = {
    navMain: [
      {
        title: "Accueil",
        url: "/",
        icon: Home,
        isActive: pathname === "/",
      },
      {
        title: "Équipe",
        url: "/employe",
        icon: Users,
        isActive: pathname === "/employe",
      },
      {
        title: "Clients",
        url: "/client",
        icon: UserSquareIcon,
        isActive: pathname.startsWith("/client"),
      },
      {
        title: "Licence",
        url: "/licence",
        icon: Copyright,
        isActive: pathname.startsWith("/licence"),
      },
      {
        title: "Requêtes",
        url: "/requete",
        icon: AlignLeft,
        isActive: pathname.startsWith("/requete"),
      },
      {
        title: "Brouillons",
        url: "/draft",
        icon: BookDashed,
        isActive: pathname.startsWith("/draft"),
        badge: canReadRequests && draftCount ? String(draftCount) : undefined,
      },
      {
        title: "Factures",
        url: "/facture",
        icon: FileChartPie,
        isActive: pathname.startsWith("/facture"),
      },
      {
        title: "Vidéos & astuces",
        url: "/video",
        icon: FileChartPie,
        isActive: pathname.startsWith("/video"),
      },
      {
        title: "Formations",
        url: "/formationuser",
        icon: FileArchive,
        isActive: pathname === "/formationuser",
      },
      {
        title: "Questions fréquentes",
        url: "/frequents",
        icon: MessageCircleQuestion,
        isActive: pathname.startsWith("/frequents"),
      },
      {
        title: "Importations",
        url: "/importation",
        icon: AppWindow,
        isActive: pathname === "/importation",
      },
      ...(canReadTrash ? [{
        title: "Corbeille",
        url: "/corbeille",
        icon: Trash2,
        isActive: pathname === "/corbeille",
      }] : []),
    ],
  };
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <Link href="/" className="crm-brand">
          <span className="crm-brand-mark">M</span>
          <span>
            <strong>Malisystem</strong>
            <small>Relation client & facturation</small>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <NavItems items={data.navMain} />
      </SidebarContent>
      <SidebarFooter className="border-t p-4">
        <UserButton />
      </SidebarFooter>
    </Sidebar>
  );
}
