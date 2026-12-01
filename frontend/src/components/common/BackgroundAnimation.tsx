import { PawPrint } from "lucide-react";
const paws = [[8, 17, 24], [22, 23, 20], [38, 19, 28], [56, 27, 22], [72, 21, 26], [88, 25, 20]];
/** Decorative, aria-hidden, GPU-friendly animation; automatically off for prefers-reduced-motion. */
export function BackgroundAnimation() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <i className="plc-blob left-[-6rem] top-[-4rem] size-72 bg-sage" /><i className="plc-blob bottom-[-5rem] right-[-4rem] size-80 bg-cream" style={{ animationDelay: "-6s" }} />
      {paws.map(([left, dur, size], i) => <PawPrint key={i} className="plc-paw" style={{ left: `${left}%`, width: size, height: size, animationDuration: `${dur}s`, animationDelay: `-${i * 4}s` }} />)}
    </div>
  );
}
