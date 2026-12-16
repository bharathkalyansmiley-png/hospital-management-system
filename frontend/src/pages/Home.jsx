import { Link } from "react-router-dom";
export default function Home() {
  return <main className="hero"><div className="hero-copy"><span className="eyebrow">WELCOME TO CAREPOINT</span><h1>Better care begins with a <em>connected</em> hospital.</h1><p>A simple, secure portal for doctors, receptionists and patients to access the services they need.</p><Link className="btn" to="/roles">Continue to portal →</Link></div><div className="hero-art"><div className="cross">✚</div><div className="art-note"><strong>Care, connected.</strong><br/>One secure place for your hospital journey.</div></div></main>;
}
