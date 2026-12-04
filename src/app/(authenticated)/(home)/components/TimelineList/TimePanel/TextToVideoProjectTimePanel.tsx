import { rulerHeightSize } from "@styles/themeValues";

import { Cursor } from "./Cursor";
import { PlayButton } from "./PlayButton";
import { Ruler } from "./Ruler";

export const TextToVideoProjectTimePanel: React.FC = () => (
  <div className="sticky z-20 top-0 flex items-center bg-element-primary">
    <PlayButton />
    <div className="px-2 w-timeline-container">
      <div className="flex flex-col justify-center w-timeline-tools bg-element-primary pointer-events-auto">
        <Ruler height={rulerHeightSize} />
        <Cursor />
      </div>
    </div>
  </div>
);
