"use client";

import { GenerateVideoProjectsCardGrid } from "@home/generate-video/components/GenerateVideoProjectsCardGrid";

export default function GenerateVideoProjectsPage() {
  return (
    <div className="flex flex-col gap-6 py-8 px-6 w-full h-full items-center overflow-y-auto scrollbar-custom">
      <div className="max-w-home-page w-full flex flex-col gap-8">
        <GenerateVideoProjectsCardGrid />
      </div>
    </div>
  );
}
