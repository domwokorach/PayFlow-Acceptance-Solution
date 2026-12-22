import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { NotFoundActions } from "../components/ui/NotFoundActions";

/**
 * Rendered by Next.js with a real HTTP 404 for any unmatched route. API connectivity failures never reach this file:
 * they are reported by the connection banner (components/ui/ApiError.tsx) and the /api routes return JSON errors.
 */
export default function NotFound() {
  return (
    <Box component="section" aria-labelledby="nf-title" sx={{ minHeight: "70dvh", display: "grid", placeItems: "center", textAlign: "center", px: 2, py: 6 }}>
      <Box sx={{ maxWidth: 440 }}>
        <Box sx={{ display: "inline-flex", bgcolor: "#0B1220", borderRadius: 1, px: 1, py: 0.5, mb: 3 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="PayFlow" height={32} style={{ display: "block", height: 32, width: "auto" }} />
        </Box>
        <Typography component="p" aria-hidden sx={{ fontSize: { xs: "5rem", sm: "7rem" }, fontWeight: 700, lineHeight: 1, letterSpacing: "-0.04em", color: "primary.main" }}>404</Typography>
        <Typography id="nf-title" variant="h4" component="h1" sx={{ mt: 1 }}>Page Not Found</Typography>
        <Typography color="text.secondary" sx={{ mt: 1.5, mb: 4 }}>The page you are looking for doesn&apos;t exist or has moved. Your payment data is unaffected.</Typography>
        <Box sx={{ display: "flex", gap: 1.5, justifyContent: "center", flexDirection: { xs: "column", sm: "row" } }}>
          <NotFoundActions />
        </Box>
      </Box>
    </Box>
  );
}
