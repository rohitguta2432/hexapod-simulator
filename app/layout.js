import "./globals.css";

export const metadata = {
  title: "HEXAPOD — IK Gait Simulator",
  description:
    "Hexapod walking robot simulator: analytic 3-DOF inverse kinematics and tripod/ripple/wave gait engine written from scratch.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
