import { ShortImage, ShortImageJob } from "@schemas/short";

import { doesShortImageJobNameASubject } from "./doesShortImageJobNameASubject";

export const buildShortImageJobChange = ({
  image,
  chosenJob,
  rememberedSubject
}: {
  image: Pick<ShortImage, "subject">;
  chosenJob: ShortImageJob;
  rememberedSubject: string | undefined;
}): { job: ShortImageJob; subject: string } => ({
  job: chosenJob,
  subject: doesShortImageJobNameASubject(chosenJob)
    ? image.subject || rememberedSubject || ""
    : ""
});
