import { getSession } from "../lib/session";
import ResearchLayoutClient from "./layout-client";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  return (
    <ResearchLayoutClient userName={session?.name ?? ""} userRole={session?.role ?? ""}>
      {children}
    </ResearchLayoutClient>
  );
}
