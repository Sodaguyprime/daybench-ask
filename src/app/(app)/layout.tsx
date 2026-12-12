import { AppShell } from "@/components/app-shell";
import { StoreProvider } from "@/lib/store";

// Data loads in the browser from localStorage (see StoreProvider), so nothing here is prerendered.
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <StoreProvider>
      <AppShell>{children}</AppShell>
    </StoreProvider>
  );
}
