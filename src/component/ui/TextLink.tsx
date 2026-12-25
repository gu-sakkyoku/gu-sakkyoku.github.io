import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

/** 次のページや場所へ進む、文字だけのリンクです。押せることは、色と右向きの印で示します。 */
export default function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="text-link">
      {children}
      <ChevronRight size={17} aria-hidden="true" />
    </a>
  );
}
