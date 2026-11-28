import type { Metadata } from "next";
import { SystemStatus } from "./system-status";

export const metadata: Metadata = {
  title: "System status",
  robots: { index: false, follow: false },
};

export default function StatusPage() {
  return <SystemStatus />;
}
