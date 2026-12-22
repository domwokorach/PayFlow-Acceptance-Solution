"use client";
import Button from "@mui/material/Button";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function NotFoundActions() {
  const router = useRouter();
  return (
    <>
      <Button component={Link} href="/" variant="contained">Back to Dashboard</Button>
      <Button variant="outlined" color="inherit" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}>Go Back</Button>
    </>
  );
}
