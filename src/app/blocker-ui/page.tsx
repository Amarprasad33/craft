import type { Metadata } from "next";
import { BlockerStage } from "./stage";

export const metadata: Metadata = {
  title: "Only Blocker popup — Craft",
  description: "The Only Blocker extension popup, every state, on a stage.",
};

export default function BlockerUIPage() {
  return <BlockerStage />;
}
