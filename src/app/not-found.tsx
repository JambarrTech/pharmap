import Link from "next/link";

export default function NotFound() {
  return (
    <div className="phone" style={{ justifyContent: "center", alignItems: "center", padding: 24, textAlign: "center" }}>
      <div>
        <h1 style={{ fontSize: 24 }}>Page introuvable</h1>
        <p className="mu s14" style={{ margin: "12px 0 20px" }}>
          Cette page n’existe pas sur PharMap.
        </p>
        <Link href="/" className="btn p" style={{ display: "inline-flex", padding: "0 24px", textDecoration: "none" }}>
          Retour à l’accueil
        </Link>
      </div>
    </div>
  );
}
