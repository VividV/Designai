import { icons, type LucideProps } from "lucide-react";
import { Wrench } from "lucide-react";

/**
 * Renders a knowledge-base icon by lucide name. Server components only:
 * importing `icons` in a client component would ship every icon to the browser.
 * (Pass the rendered element to client components as a prop instead.)
 */
export function ToolIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = icons[name as keyof typeof icons] ?? Wrench;
  return <Icon aria-hidden="true" {...props} />;
}
