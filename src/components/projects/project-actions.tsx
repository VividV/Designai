"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, ExternalLink, MoreHorizontal, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteProjectAction, setArchivedAction, setFavouriteAction } from "@/app/actions/projects";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function FavouriteButton({
  id,
  title,
  favourite,
}: {
  id: string;
  title: string;
  favourite: boolean;
}) {
  const [optimistic, setOptimistic] = useOptimistic(favourite);
  const [, startTransition] = useTransition();
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-pressed={optimistic}
      aria-label={optimistic ? `Remove ${title} from favourites` : `Add ${title} to favourites`}
      onClick={() =>
        startTransition(async () => {
          setOptimistic(!optimistic);
          const res = await setFavouriteAction(id, !optimistic);
          if (!res.ok) toast.error("Couldn’t update favourites. Please try again.");
        })
      }
    >
      <Star className={cn(optimistic && "fill-brand text-brand")} />
    </Button>
  );
}

export function ProjectMenu({
  id,
  title,
  archived,
  afterDelete,
}: {
  id: string;
  title: string;
  archived: boolean;
  afterDelete?: "projects";
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const archive = () =>
    startTransition(async () => {
      const res = await setArchivedAction(id, !archived);
      if (res.ok) toast.success(archived ? "Project restored." : "Project archived.");
      else toast.error("Couldn’t update the project. Please try again.");
    });

  const remove = () =>
    startTransition(async () => {
      const res = await deleteProjectAction(id, afterDelete ? { redirectTo: routes.projects } : {});
      if (res?.ok) toast.success("Project deleted.");
      else if (res && !res.ok) toast.error("Couldn’t delete the project. Please try again.");
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Options for ${title}`}
            disabled={pending}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={routes.project(id)}>
              <ExternalLink /> Open
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={archive}>
            {archived ? <ArchiveRestore /> : <Archive />}{" "}
            {archived ? "Restore from archive" : "Archive"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the project, its images, tutorial and progress. If you might
              want it later, archive it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
