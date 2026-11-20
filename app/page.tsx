import ShortlistClient from "@/components/ShortlistClient";

export default function Home() {
  return (
    <>
      <header className="topbar">
        <span className="logo">
          Teyrano<em>.</em>
        </span>
        <span className="tag">Comparison Desk · Slice S40</span>
      </header>
      <ShortlistClient />
    </>
  );
}
