import "./globals.css";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
export const viewport = { viewportFit: "cover" };
export const metadata = {
  title: "AI Business Studio",
  description: "Văn phòng kinh doanh AI",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html data-theme="dark" lang="vi" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.studioTheme==='light'?'light':'dark'}catch{}",
          }}
        />
        {children}
      </body>
    </html>
  );
}
