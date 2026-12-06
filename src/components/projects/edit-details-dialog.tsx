"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { updateProjectDetailsAction } from "@/app/actions/projects";
import { ProjectDetailsForm } from "@/components/projects/project-details-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function EditDetailsDialog({
  project,
  collections,
}: {
  project: { id: string; title: string; description: string | null; collection: string | null };
  collections: string[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil /> Edit details
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Project details</DialogTitle>
          <DialogDescription>
            These help the AI understand what you want to learn.
          </DialogDescription>
        </DialogHeader>
        <ProjectDetailsForm
          action={updateProjectDetailsAction.bind(null, project.id)}
          defaults={project}
          collections={collections}
          submitLabel="Save"
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
