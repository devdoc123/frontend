export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-2 px-6 text-center">
      <h1 className="text-2xl font-bold text-slate-800">You are offline</h1>
      <p className="text-slate-500">
        This page isn&apos;t available without a connection. Reconnect to load the latest data — cached screens remain
        available.
      </p>
    </div>
  );
}
