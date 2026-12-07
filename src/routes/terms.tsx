import { createFileRoute, Link } from "@tanstack/react-router";
import { CaliosLogo } from "@/components/auth/AuthPage";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/terms")({
  head: () =>
    pageHead(
      "Terms of Service",
      "Calios terms of service placeholder. No legal policy has been published.",
    ),
  component: () => (
    <section className="access-screen">
      <CaliosLogo />
      <h1>Terms of Service</h1>
      <p>
        This is a placeholder. Calios has not published its terms of service yet. This page is not a
        legal policy.
      </p>
      <Button asChild variant="outline">
        <Link to="/signup">Back to Sign Up</Link>
      </Button>
    </section>
  ),
});
