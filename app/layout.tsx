import "./globals.css";

export const metadata = {
  title: "HSBC Merchant",
  description: "Merchant workspace",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
