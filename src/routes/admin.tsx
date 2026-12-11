import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "./dashboard";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin - KartuBisnisKu" },
      { name: "description", content: "Kelola data administrasi KartuBisnisKu di Cloudflare D1." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});
