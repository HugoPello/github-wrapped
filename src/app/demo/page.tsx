import type { Metadata } from "next";
import { ShareActions } from "@/components/share/ShareActions";
import { StoryPlayer } from "@/components/stories/StoryPlayer";
import { getMockWrappedData } from "@/lib/mocks/wrapped-mock";
import { DEFAULT_WRAPPED_YEAR } from "@/types/wrapped";

export const metadata: Metadata = {
  title: `Live Demo (${DEFAULT_WRAPPED_YEAR})`,
  description:
    "Experience the full 7-slide animated GitHub Wrapped story with sample developer data.",
};

export default function DemoPage() {
  const demoData = getMockWrappedData();
  return <StoryPlayer data={demoData} shareActions={<ShareActions data={demoData} />} />;
}
