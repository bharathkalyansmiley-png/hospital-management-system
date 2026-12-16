import { Link } from "react-router-dom";
const roles = [{id:"doctor",icon:"🩺",desc:"Clinical workspace and patient care"},{id:"receptionist",icon:"🗂️",desc:"Reception desk, staff management and appointments"},{id:"patient",icon:"💙",desc:"Your personal care portal"}];
export default function RoleSelect() {
 return <main className="page"><div className="intro"><span className="eyebrow">SECURE PORTAL</span><h1>Choose your role</h1><p>Select the account type you want to access.</p></div><div className="role-grid">{roles.map(r=><article className="role-card" key={r.id}><div className="role-icon">{r.icon}</div><h2>{r.id[0].toUpperCase()+r.id.slice(1)}</h2><p>{r.desc}</p><Link className="btn secondary" to={`/auth/${r.id}`}>Continue →</Link></article>)}</div></main>;
}
