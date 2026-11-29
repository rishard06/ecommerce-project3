import AnnouncementBar from "@/components/layout/AnnouncementBar";
import NavBar from "@/components/layout/NavBar";
import Footer from "@/components/layout/Footer";
import MeshGradientBackground from "@/components/layout/MeshGradientBackground";

export default function ShopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/*
       * Viewport-fixed backdrop, mounted at the bottom of the stack.
       * It lives here — not inside <header> — because the hero establishes a
       * z-0 stacking context that would paint the fixed -z-10 mesh above the
       * unpositioned <main> and wash the catalog through the footer.
       */}
      <MeshGradientBackground />
      <AnnouncementBar />
      <NavBar />
      {children}
      <Footer />
    </>
  );
}
