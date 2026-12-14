import Image from "next/image";

export default function Loading() {
  return (
    <main className="workspace-loading">
      <div className="workspace-loading-content" role="status">
        <div className="workspace-loading-logo" aria-hidden="true">
          <Image src="/logo.png" width={164} height={55} alt="" loading="eager" />
        </div>
        <div className="workspace-loading-track" aria-hidden="true" />
        <p>Loading workspace…</p>
      </div>
    </main>
  );
}
