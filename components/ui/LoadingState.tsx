import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { PageLoader } from "./PageLoader";

/** Clock Ring caption above skeleton rows that match compact table row height, so the layout does not move when data arrives. */
export function LoadingState({ rows = 5, height = 32 }: { rows?: number; height?: number }) {
  return (
    <Box>
      <PageLoader />
      <Box aria-hidden sx={{ display: "grid", gap: 0.75, p: 2, pt: 0 }}>
        {Array.from({ length: rows }, (_, i) => <Skeleton key={i} variant="rounded" height={height} />)}
      </Box>
    </Box>
  );
}
