import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api";

export default function AuthPage() {
 const { role }=useParams();
 const valid=["doctor","receptionist","patient"].includes(role);
 const [form,setForm]=useState({password:"",mobile:""});
 const [remember,setRemember]=useState(false);
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const [loginSuccess,setLoginSuccess]=useState(false);
 const [otpStep,setOtpStep]=useState(false);
 const [otpChallenge,setOtpChallenge]=useState(null);
 const [otpChannel,setOtpChannel]=useState("email");
 const [otpCode,setOtpCode]=useState("");
 const [showPassword,setShowPassword]=useState(false);
 const {setSession}=useAuth();
 const navigate=useNavigate();

 useEffect(()=>{
  setError("");
  setForm({password:"",mobile:""});
  setOtpStep(false);
  setOtpCode("");
  setShowPassword(false);
  const saved=localStorage.getItem(`hospital_remember_${role}`);
  if(saved){
   try {
    const credentials=JSON.parse(saved);
    setForm({password:"",mobile:credentials.mobile||credentials.email||""});
    setRemember(true);
   } catch {
    localStorage.removeItem(`hospital_remember_${role}`);
   }
  } else {
   setRemember(false);
  }
 },[role]);

 if(!valid) return <main className="page"><h1>Unknown role</h1><Link to="/roles">Choose a role</Link></main>;
 const title=role[0].toUpperCase()+role.slice(1);

 const normalizeMobileInput=value=>{
  const digits=String(value||"").replace(/\D/g,"");
  if(!digits) return "";
  if(digits.length===12&&digits.startsWith("91")) return digits.slice(2);
  return digits.slice(0,10);
 };

 const change=e=>{
  const value=e.target.name==="mobile"
   ? normalizeMobileInput(e.target.value)
   : e.target.value;
  setForm({...form,[e.target.name]:value});
 };

 async function submit(e){
  e.preventDefault();
  setError("");
  setLoginSuccess(false);
  setBusy(true);
  try {
   if(otpStep){
    const response=await api.post("/auth/verify-otp",{challengeId:otpChallenge,otp:otpCode,channel:otpChannel});
    setSession(response.data.token,response.data.user);
    if(remember){
     localStorage.setItem(`hospital_remember_${role}`,JSON.stringify({mobile:form.mobile}));
    } else {
     localStorage.removeItem(`hospital_remember_${role}`);
    }
    setLoginSuccess(true);
    window.setTimeout(()=>navigate(`/dashboard/${response.data.user.role}`),650);
    return;
   }
   const response=await api.post("/auth/login",{mobile:form.mobile,password:form.password,role});
   if(response.data.requiresOtp){
    setOtpChallenge(response.data.challengeId);
    setOtpChannel("mobile");
    setOtpStep(true);
    setBusy(false);
    return;
   }
   const user=response.data.user;
   setSession(response.data.token,user);
   if(remember){
    localStorage.setItem(`hospital_remember_${role}`,JSON.stringify({mobile:form.mobile}));
   } else {
    localStorage.removeItem(`hospital_remember_${role}`);
   }
   setLoginSuccess(true);
   window.setTimeout(()=>navigate(`/dashboard/${user.role}`),650);
  } catch(err){
   if(!err.response){
    setError("Cannot reach the server. Make sure the backend is running and refresh the page.");
   } else {
    setError(err.response.data?.message||"Something went wrong. Please try again.");
   }
  } finally {
   setBusy(false);
  }
 }

 return <main className="auth-wrap"><section className="auth-card">
  <Link className="back" to="/roles">← Change role</Link>
  <span className="eyebrow">{title.toUpperCase()} PORTAL</span>
  <h1>Welcome back</h1>
  <p>Sign in to continue to your dashboard.</p>
  {otpStep?<form onSubmit={submit}>
   <div className="otp-channels"><button type="button" className="active">SMS OTP</button></div>
   <label>Enter 4-digit OTP<input name="otp" value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g,"").slice(0,4))} inputMode="numeric" autoComplete="one-time-code" minLength="4" maxLength="4" required placeholder="0000"/></label>
   <button className={`btn full${busy?" is-loading":""}${loginSuccess?" is-success":""}`} disabled={busy||loginSuccess}>{loginSuccess?<><span className="button-icon">✓</span> Login successful</>:busy?<><span className="button-spinner"/> Verifying...</>:"Verify OTP"}</button>
   <button type="button" className="otp-back" onClick={()=>{setOtpStep(false);setOtpCode("");setError("");}}>← Back to login</button>
  </form>:<form onSubmit={submit} autoComplete="on">
   <label>Mobile number<div className="mobile-input"><span>+91</span><input type="tel" name="mobile" value={form.mobile} onChange={change} required minLength="10" maxLength="10" inputMode="numeric" autoComplete="tel" placeholder="98765 43210"/></div></label>
   <label>Password<div className="password-input"><input type={showPassword?"text":"password"} name="password" value={form.password} onChange={change} required autoComplete="current-password" placeholder="Your password"/><button type="button" className="password-toggle" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?"Hide":"Show"}</button></div></label>
   <label className="remember-label"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> Remember my mobile number</label>
   <button className={`btn full${busy?" is-loading":""}${loginSuccess?" is-success":""}`} disabled={busy||loginSuccess}>
    {loginSuccess?(<><span className="button-icon">✓</span> Login successful</>):busy?<><span className="button-spinner"/> Signing in...</>:"Login securely"}
   </button>
  </form>}
  {error&&<div className="alert error">{error}</div>}
  {remember&&<p className="hint">Your mobile number is stored in this browser. Your password must be entered for each login.</p>}
 </section></main>;
}
