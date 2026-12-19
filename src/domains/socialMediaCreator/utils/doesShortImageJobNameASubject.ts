import { ShortImageJob } from "@schemas/short";

const JOBS_WITH_SUBJECT: ShortImageJob[] = ["use_as_is", "draw_from"];

export const doesShortImageJobNameASubject = (job: ShortImageJob | null) =>
  job !== null && JOBS_WITH_SUBJECT.includes(job);
