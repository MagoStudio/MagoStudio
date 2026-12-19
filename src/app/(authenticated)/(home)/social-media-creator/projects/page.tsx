"use client";

import { SocialMediaCreatorShortsCardGrid } from "@home/social-media-creator/components/SocialMediaCreatorShortsCardGrid";

export default function SocialMediaCreatorProjectsPage() {
  return (
    <div className="flex flex-col gap-6 px-4 py-5 sm:px-6 sm:py-8 w-full h-full items-center overflow-y-auto scrollbar-custom">
      <div className="max-w-home-page w-full flex flex-col gap-8">
        <SocialMediaCreatorShortsCardGrid />
      </div>
    </div>
  );
}
