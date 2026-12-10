export default function App() {
  return (
    <main className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-xl border border-border-hairline bg-surface p-8 text-center">
        <img
          src="/lostory-logo.png"
          alt="Lostory — Every lost item has a story."
          className="mx-auto h-28 w-auto object-contain"
        />
        <p className="mt-4 text-sm text-ink-secondary">
          Community-powered lost and found platform.
        </p>
      </div>
    </main>
  );
}
