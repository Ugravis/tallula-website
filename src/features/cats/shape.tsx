import css from "./cats.module.css";

export type Pose = "assis" | "guet" | "tete" | "dort";

const VIEW: Record<Pose, string> = { assis: "-104 -358 272 372", guet: "-72 -356 144 122", tete: "-76 -356 152 180", dort: "-150 -128 300 134" };

/** A small cat in one sheet of paper: seated, peeping over an edge, only her head, or asleep. */
export const CatShape = ({ pose }: { pose: Pose }) => (
  <svg viewBox={VIEW[pose]} className={css.shape} aria-hidden="true">
    {pose === "dort" ? (
      <>
        <path data-part="fur" d="M-128 4C-150-34-120-92-44-104C40-118 128-84 134-30C137-6 122 4 100 4Z" />
        <path data-part="fur" d="M-140 0C-150-30-138-56-118-62L-120-96L-94-74C-84-76-72-76-62-73L-40-96L-40-60C-24-46-22-18-34 0Z" />
        <path data-part="line" d="M134-26C130 0 70-2 30-8M-118-34Q-108-26-98-34M-74-34Q-64-26-54-34" />
        <g data-part="eyes"><path d="M-120-36Q-108-50-96-36Q-108-24-120-36ZM-76-36Q-64-50-52-36Q-64-24-76-36Z" /></g>
      </>
    ) : (
      <>
        {pose === "assis" && <><path data-part="tail" d="M44-22C120-34 170 8 158 66" transform="translate(0 -62)" /><path data-part="fur" d="M-66 8C-94-18-98-84-76-136C-62-168-50-184-46-204L46-204C50-184 62-168 76-136C98-84 94-18 66 8Z" /></>}
        <path data-part="fur" d="M-64-226C-72-262-66-288-62-304L-60-352C-42-340-28-322-20-308C-7-312 7-312 20-308C28-322 42-340 60-352L62-304C66-288 72-262 64-226C56-192 26-178 0-178C-26-178-56-192-64-226Z" />
        <g data-part="eyes"><path d="M-44-250Q-28-268-12-250Q-28-236-44-250ZM44-250Q28-268 12-250Q28-236 44-250Z" /></g>
        <path data-part="slit" d="M-28-262V-240M28-262V-240" />
      </>
    )}
  </svg>
);
