"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

/** App-wide toast host. Trigger toasts with `import { toast } from "sonner"`. */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast: "!rounded-xl !border-border !bg-card !text-card-foreground !shadow-lifted",
          description: "!text-muted-foreground",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
