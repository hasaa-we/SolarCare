import "@/styles/landing.css";
import Navbar from "@/components/landingPage/navbar";
import Footer from "@/components/landingPage/footer";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="landing flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
