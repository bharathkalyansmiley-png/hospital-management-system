import { Link } from "react-router-dom";
export default function SiteLayout({ children }) {
  return <><header className="topbar"><Link className="brand" to="/">✚ CarePoint</Link><span>Hospital Management System</span><Link to="/roles">Get started</Link></header>{children}<footer>© {new Date().getFullYear()} CarePoint Hospital · Secure patient-first care</footer></>;
}
