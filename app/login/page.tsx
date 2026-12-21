import type { Metadata } from "next";
import { AuthShell } from "../../components/auth/AuthShell";
import { LoginForm } from "../../components/auth/LoginForm";
import "../tailwind.css";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function LoginPage() { return <AuthShell><LoginForm /></AuthShell>; }
