import type { Ref } from "react";
import { Holly, Pine, Sparkles } from "./Ornaments";

/** The Merry Christmas "text box". Snow piles up along its top edge. */
export default function MerryCard({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div className="card" ref={ref} role="img" aria-label="Merry Christmas. Maayong Pasko. Love, Bel.">
      <Sparkles className="orn orn-sparkles" />
      <Pine className="orn orn-pine" />
      <Holly className="orn orn-holly-tr" />
      <Holly className="orn orn-holly-bl" flip />
      <p className="merry" aria-hidden="true">
        <span className="merry-1">Merry</span>
        <span className="merry-2">Christmas</span>
      </p>
      <p className="pasko" aria-hidden="true">
        Maayong Pasko
      </p>
      <p className="sign" aria-hidden="true">
        love, Bel
      </p>
    </div>
  );
}
