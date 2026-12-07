import { createFileRoute, Link } from "@tanstack/react-router";
import { CaliosLogo } from "@/components/auth/AuthPage";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/privacy")({
  head: () =>
    pageHead(
      "Privacy Policy",
      "Calios privacy policy placeholder. No legal policy has been published.",
    ),
  component: () => (
    <section className="access-screen">
      <CaliosLogo />
      <h1>Privacy Policy</h1>
      <p>
        This is a placeholder. Calios has not published its privacy policy yet. This page is not a
        legal policy.
      </p>
      <Button asChild variant="outline">
        <Link to="/signup">Back to Sign Up</Link>
      </Button>
    </section>
  ),
});
