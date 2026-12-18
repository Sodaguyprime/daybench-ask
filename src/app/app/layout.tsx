import { AppShell } from "@/components/app-shell";
import { BookingLinkSync } from "@/components/booking-link-sync";
import { StoreProvider } from "@/lib/store";

// Data loads in the browser from localStorage (see StoreProvider), so nothing here is prerendered.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <StoreProvider>
      <AppShell>{children}</AppShell>
      <BookingLinkSync />
    </StoreProvider>
  );
}
