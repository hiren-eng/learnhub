import { getLandingPages } from "@/lib/landing-pages";
import { PagesManager } from "./PagesManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Landing pages — LearnHub",
};

export default async function LandingPagesPage() {
  const pages = await getLandingPages();
  return <PagesManager initial={pages} />;
}
