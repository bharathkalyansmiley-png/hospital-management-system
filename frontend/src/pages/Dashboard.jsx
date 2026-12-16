import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api";

export default function Dashboard() {
 const {user,logout}=useAuth();
 const [data,setData]=useState(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState("");

 const [pending,setPending]=useState([]);
 const [summary,setSummary]=useState(null);
 const [users,setUsers]=useState([]);
 const [reports,setReports]=useState(null);
 const [activity,setActivity]=useState([]);
 const [notifications,setNotifications]=useState([]);
 const [appointments,setAppointments]=useState([]);
 const [settings,setSettings]=useState(null);
 const [activeTab,setActiveTab]=useState("overview");
 const [search,setSearch]=useState("");
 const [passwordNotice,setPasswordNotice]=useState("");
 const [passwordForm,setPasswordForm]=useState({currentPassword:"",newPassword:"",confirmPassword:""});
 const [adminForm,setAdminForm]=useState({name:"",email:"",mobile:"",password:"",confirmPassword:""});
 const [staffForm,setStaffForm]=useState({name:"",email:"",mobile:"",role:"doctor",password:"",confirmPassword:""});
 const [doctors,setDoctors]=useState([]);
 const [booking,setBooking]=useState({patientName:"",patientEmail:"",doctorEmail:"",date:"",time:"",reason:""});
 const [directory,setDirectory]=useState([]);
 const [expenses,setExpenses]=useState([]);
 const [expenseTotal,setExpenseTotal]=useState(0);
 const [expenseForm,setExpenseForm]=useState({category:"",description:"",amount:""});
 const [bills,setBills]=useState([]);
 const [billForm,setBillForm]=useState({patientName:"",patientEmail:"",items:"",amount:""});
 const [staffAccounts,setStaffAccounts]=useState([]);
 const [pendingStaff,setPendingStaff]=useState([]);
 const [doctorTab,setDoctorTab]=useState("scheduled");
 const [patientTab,setPatientTab]=useState("appointments");
 const [records,setRecords]=useState([]);
 const [recordForm,setRecordForm]=useState({patientName:"",patientEmail:"",appointmentId:"",diagnosis:"",prescription:"",notes:""});
 const [patientRegistration,setPatientRegistration]=useState({name:"",email:"",mobile:"",password:"",confirmPassword:""});
 const [receptionTab,setReceptionTab]=useState("overview");

 const loadAdmin=async()=>{
  setBusy("loading"); setError("");
  try {
   const [p,s,u,r,a,n,ap,st,d]=await Promise.all([
    api.get("/admin/pending-users"),api.get("/admin/summary"),api.get("/admin/users"),
    api.get("/admin/reports"),api.get("/admin/activity"),api.get("/admin/notifications"),
    api.get("/admin/appointments"),api.get("/admin/settings"),api.get("/operations/directory")
   ]);
   setPending(p.data.users);setSummary(s.data.summary);setUsers(u.data.users);setReports(r.data.reports);
   setActivity(a.data.logs);setNotifications(n.data.notifications);setAppointments(ap.data.appointments);setSettings(st.data.settings);setDirectory(d.data.users);
  } catch(e){setError(e.response?.data?.message||"Unable to load admin data.");}
  finally{setBusy("");}
 };

 const loadWorkspace=async()=>{
  setBusy("loading");setError("");
  try {
   if(user.role==="patient"){
    const [doctorsRes,appointmentsRes,billsRes,recordsRes]=await Promise.all([
     api.get("/operations/doctors"),api.get("/operations/appointments"),api.get("/operations/bills"),api.get("/operations/records")
    ]);
    setDoctors(doctorsRes.data.doctors);setAppointments(appointmentsRes.data.appointments);setBills(billsRes.data.bills);setRecords(recordsRes.data.records);
   }
   if(user.role==="doctor"){
    const [appointmentsRes,recordsRes]=await Promise.all([
     api.get("/operations/appointments"),api.get("/operations/records")
    ]);
    setAppointments(appointmentsRes.data.appointments);setRecords(recordsRes.data.records);
   }
   if(user.role==="receptionist"){
    const [directoryRes,appointmentsRes,expensesRes,doctorsRes,billsRes]=await Promise.all([
     api.get("/operations/directory"),api.get("/operations/appointments"),api.get("/operations/expenses"),api.get("/operations/doctors"),api.get("/operations/bills")
    ]);
    setDirectory(directoryRes.data.users);setAppointments(appointmentsRes.data.appointments);setExpenses(expensesRes.data.expenses);setExpenseTotal(expensesRes.data.total);setDoctors(doctorsRes.data.doctors);setBills(billsRes.data.bills);
   }
  } catch(e){setError(e.response?.data?.message||"Unable to load workspace.");}
  finally{setBusy("");}
 };

 useEffect(()=>{
  api.get(`/dashboard/${user.role}`).then(r=>setData(r.data)).catch(e=>setError(e.response?.data?.message||"Unable to load dashboard."));
  if(user.role==="receptionist"){
   loadWorkspace();
   loadAdmin();
  } else loadWorkspace();
 },[user.role]);

 const approve=async id=>{
  setBusy(id);setError("");setNotice("");
  try{const {data}=await api.patch(`/admin/users/${id}/approve`);setNotice(`${data.user.name} approved.`);await loadAdmin();}
  catch(e){setError(e.response?.data?.message||"Unable to approve account.");}finally{setBusy("");}
 };
 const declineUser=async item=>{
  if(!window.confirm(`Decline and remove ${item.name}?`))return;
  setBusy(item._id);setError("");
  try{await api.delete(`/admin/users/${item._id}/decline`);setNotice("Account declined.");await loadAdmin();}
  catch(e){setError(e.response?.data?.message||"Unable to decline account.");}finally{setBusy("");}
 };
 const toggleUser=async item=>{
  setBusy(item._id);setError("");
  try{await api.patch(`/admin/users/${item._id}/status`,{active:!item.active});setNotice("Account status updated.");await loadAdmin();}
  catch(e){setError(e.response?.data?.message||"Unable to update account.");}finally{setBusy("");}
 };
 const createAdmin=async event=>{
  event.preventDefault();setBusy("create-admin");setError("");setNotice("");
  if(adminForm.password!==adminForm.confirmPassword){setError("Passwords do not match.");setBusy("");return;}
  try{const {data}=await api.post("/admin/users",{name:adminForm.name,email:adminForm.email,mobile:adminForm.mobile,password:adminForm.password});setNotice(data.message);setAdminForm({name:"",email:"",mobile:"",password:"",confirmPassword:""});await loadAdmin();}
  catch(e){setError(e.response?.data?.message||"Unable to create admin.");}finally{setBusy("");}
 };
 const createStaff=async event=>{
  event.preventDefault();setBusy("create-staff");setError("");setNotice("");
  if(staffForm.password!==staffForm.confirmPassword){setError("Passwords do not match.");setBusy("");return;}
  try{
   const {data}=await api.post("/admin/users",{name:staffForm.name,email:staffForm.email,mobile:staffForm.mobile,role:staffForm.role,password:staffForm.password});
   setNotice(data.message);
   setStaffForm({name:"",email:"",mobile:"",role:"doctor",password:"",confirmPassword:""});
   await loadAdmin();
  }catch(e){setError(e.response?.data?.message||"Unable to create staff account.");}finally{setBusy("");}
 };
 const searchUsers=async value=>{
  setSearch(value);
  try{const {data}=await api.get("/admin/users",{params:{search:value}});setUsers(data.users);}catch(e){setError(e.response?.data?.message||"Unable to search.");}
 };
 const changePassword=async event=>{
  event.preventDefault();setPasswordNotice("");setError("");
  if(passwordForm.newPassword!==passwordForm.confirmPassword){setError("Passwords do not match.");return;}
  try{const {data}=await api.patch("/auth/password",{currentPassword:passwordForm.currentPassword,newPassword:passwordForm.newPassword});setPasswordNotice(data.message);setPasswordForm({currentPassword:"",newPassword:"",confirmPassword:""});}
  catch(e){setError(e.response?.data?.message||"Unable to change password.");}
 };
 const saveSettings=async event=>{
  event.preventDefault();try{const {data}=await api.put("/admin/settings",settings);setNotice(data.message);}catch(e){setError(e.response?.data?.message||"Unable to save settings.");}
 };
 const createAppointment=async event=>{
  event.preventDefault();setError("");setNotice("");
  try{const {data}=await api.post("/operations/appointments",booking);setNotice(data.message);setBooking({patientName:"",patientEmail:"",doctorEmail:"",date:"",time:"",reason:""});await loadWorkspace();}
  catch(e){setError(e.response?.data?.message||"Unable to book appointment.");}
 };
 const updateAppointment=async(id,status)=>{
  try{await api.patch(`/operations/appointments/${id}/status`,{status});setNotice("Appointment updated.");await loadWorkspace();}catch(e){setError(e.response?.data?.message||"Unable to update appointment.");}
 };
 const createBill=async event=>{
 event.preventDefault();setError("");setNotice("");
 try{
  const {data}=await api.post("/operations/bills",{...billForm,amount:Number(billForm.amount)});
  setNotice(data.message);
  setBillForm({patientName:"",patientEmail:"",items:"",amount:""});
  await loadWorkspace();
 }catch(e){setError(e.response?.data?.message||"Unable to create bill.");}
 };
 const updateBill=async(id,status)=>{
 try{await api.patch(`/operations/bills/${id}/status`,{status});setNotice(status==="paid"?"Bill marked paid.":"Bill cancelled.");await loadWorkspace();}
 catch(e){setError(e.response?.data?.message||"Unable to update bill.");}
 };
 const deleteBill=async bill=>{
 if(!window.confirm(`Delete bill for ${bill.patientName}?`))return;
 try{await api.delete(`/operations/bills/${bill._id}`);setNotice("Bill deleted.");await loadWorkspace();}
 catch(e){setError(e.response?.data?.message||"Unable to delete bill.");}
 };
 const approveStaff=async id=>{
  setBusy(id);setError("");setNotice("");
  try{await api.patch(`/admin/users/${id}/approve`);setNotice("Staff account approved.");await loadWorkspace();}
  catch(e){setError(e.response?.data?.message||"Unable to approve staff account.");}finally{setBusy("");}
 };
 const declineStaff=async item=>{
  if(!window.confirm(`Decline and remove ${item.name}?`))return;
  setBusy(item._id);setError("");setNotice("");
  try{await api.delete(`/admin/users/${item._id}/decline`);setNotice("Staff account declined.");await loadWorkspace();}
  catch(e){setError(e.response?.data?.message||"Unable to decline staff account.");}finally{setBusy("");}
 };
 const toggleStaff=async item=>{
  setBusy(item._id);setError("");setNotice("");
  try{await api.patch(`/admin/users/${item._id}/status`,{active:!item.active});setNotice("Staff account status updated.");await loadWorkspace();}
  catch(e){setError(e.response?.data?.message||"Unable to update staff account.");}finally{setBusy("");}
 };
 const createExpense=async event=>{
  event.preventDefault();
  try{await api.post("/operations/expenses",{...expenseForm,amount:Number(expenseForm.amount)});setNotice("Expense added.");setExpenseForm({category:"",description:"",amount:""});await loadWorkspace();}
  catch(e){setError(e.response?.data?.message||"Unable to add expense.");}
 };
 const registerPatient=async event=>{
  event.preventDefault();setError("");setNotice("");
  if(patientRegistration.password!==patientRegistration.confirmPassword){setError("Passwords do not match.");return;}
  try{
   const {data}=await api.post("/operations/patients",patientRegistration);
   setNotice(data.message);
   setPatientRegistration({name:"",email:"",mobile:"",password:"",confirmPassword:""});
   await loadWorkspace();
  }catch(e){setError(e.response?.data?.message||"Unable to register patient.");}
 };
 const createMedicalRecord=async event=>{
  event.preventDefault();setError("");setNotice("");
  try{
   const {data}=await api.post("/operations/records",recordForm);
   setNotice(data.message);
   setRecordForm({patientName:"",patientEmail:"",appointmentId:"",diagnosis:"",prescription:"",notes:""});
   await loadWorkspace();
  }catch(e){setError(e.response?.data?.message||"Unable to save medical record.");}
 };

 const adminTabs=["overview","users","appointments","reports","activity","settings","notifications"];
 const scrollWorkspace=(sectionId)=>{
  const targets={
   "reception-overview":"RECEPTION & ADMINISTRATION",
   "reception-staff":"Staff account approval",
   "reception-directory":"Directory",
   "reception-appointments":"Appointments",
   "reception-billing":"Create bill",
   "reception-expenses":"Add expense"
  };
  const heading=targets[sectionId];
  if(heading==="RECEPTION & ADMINISTRATION"){
   document.querySelector(".summary-grid")?.scrollIntoView({behavior:"smooth",block:"start"});
   return;
  }
  const panel=[...document.querySelectorAll(".admin-panel")].find(element=>element.querySelector("h2")?.textContent===heading);
  panel?.scrollIntoView({behavior:"smooth",block:"start"});
 };
 return <main className="page dashboard">
  <div className="dash-head"><div><span className="eyebrow">{user.role.toUpperCase()} WORKSPACE</span><h1>{data?.title||"Your dashboard"}</h1><p>{data?.message||"Loading..."}</p></div><button className="btn outline" onClick={logout}>Log out</button></div>
  {error&&<div className="alert error">{error}</div>}{notice&&<div className="alert success">{notice}</div>}{passwordNotice&&<div className="alert success">{passwordNotice}</div>}
  {user.role==="patient"&&<>
   <nav className="admin-tabs">
    <button className={patientTab==="appointments"?"active":""} onClick={()=>setPatientTab("appointments")}>Appointments</button>
    <button className={patientTab==="bills"?"active":""} onClick={()=>setPatientTab("bills")}>Bills</button>
     <button className={patientTab==="records"?"active":""} onClick={()=>setPatientTab("records")}>Medical records</button>
   </nav>
   {patientTab==="appointments"&&<>
    <section className="admin-panel"><h2>Book an appointment</h2><form onSubmit={createAppointment} className="appointment-form"><label>Doctor<select value={booking.doctorEmail} onChange={e=>setBooking({...booking,doctorEmail:e.target.value})} required><option value="">Choose doctor</option>{doctors.map(d=><option key={d._id} value={d.email}>{d.name}</option>)}</select></label><label>Date<input type="date" value={booking.date} min={new Date().toISOString().slice(0,10)} onChange={e=>setBooking({...booking,date:e.target.value})} required/></label><label>Time<input type="time" value={booking.time} onChange={e=>setBooking({...booking,time:e.target.value})} required/></label><label>Reason<input value={booking.reason} onChange={e=>setBooking({...booking,reason:e.target.value})} placeholder="Reason for visit"/></label><button className="btn">Book appointment</button></form></section>
    <section className="admin-panel"><h2>My appointments</h2>{appointments.map(item=><article className="pending-row" key={item._id}><div><strong>{item.doctorName}</strong><p>{item.date} at {item.time} · {item.reason}</p></div><span className="role-badge">{item.status}</span></article>)}{appointments.length===0&&<p className="hint">No appointments.</p>}</section>
   </>}
   {patientTab==="bills"&&<section className="admin-panel"><h2>My bills</h2>{bills.map(bill=><article className="pending-row" key={bill._id}><div><strong>{bill.items}</strong><p>{bill.createdAt?new Date(bill.createdAt).toLocaleDateString():""}</p></div><strong>₹{bill.amount}</strong><span className="role-badge">{bill.status}</span></article>)}{bills.length===0&&<p className="hint">No bills found.</p>}</section>}
   {patientTab==="records"&&<section className="admin-panel"><h2>My medical records</h2>{records.map(record=><article className="activity-row" key={record._id}><strong>{record.diagnosis}</strong><p>Dr. {record.doctorName} · Prescription: {record.prescription||"None"} · Notes: {record.notes||"None"}</p><span>{record.createdAt?new Date(record.createdAt).toLocaleDateString():""}</span></article>)}{records.length===0&&<p className="hint">No medical records.</p>}</section>}
  </>}
  {user.role==="doctor"&&<>
   <nav className="admin-tabs">
    <button className={doctorTab==="scheduled"?"active":""} onClick={()=>setDoctorTab("scheduled")}>Scheduled</button>
    <button className={doctorTab==="completed"?"active":""} onClick={()=>setDoctorTab("completed")}>Completed</button>
    <button className={doctorTab==="all"?"active":""} onClick={()=>setDoctorTab("all")}>All appointments</button>
    <button className={doctorTab==="records"?"active":""} onClick={()=>setDoctorTab("records")}>Medical records</button>
   </nav>
   <section className="summary-grid"><article><strong>{appointments.length}</strong><span>Appointments</span></article><article><strong>{appointments.filter(a=>a.status==="scheduled").length}</strong><span>Scheduled</span></article><article><strong>{appointments.filter(a=>a.status==="completed").length}</strong><span>Completed</span></article></section>
    {doctorTab==="records"?<>
     <section className="admin-panel"><h2>Add medical record</h2><form onSubmit={createMedicalRecord} className="settings-form">
      <label>Patient name<input value={recordForm.patientName} onChange={e=>setRecordForm({...recordForm,patientName:e.target.value})} required/></label>
      <label>Patient email<input type="email" value={recordForm.patientEmail} onChange={e=>setRecordForm({...recordForm,patientEmail:e.target.value})} required/></label>
      <label>Appointment<select value={recordForm.appointmentId} onChange={e=>setRecordForm({...recordForm,appointmentId:e.target.value})}><option value="">Optional</option>{appointments.map(item=><option key={item._id} value={item._id}>{item.patientName} · {item.date}</option>)}</select></label>
      <label>Diagnosis<input value={recordForm.diagnosis} onChange={e=>setRecordForm({...recordForm,diagnosis:e.target.value})} required/></label>
      <label>Prescription<input value={recordForm.prescription} onChange={e=>setRecordForm({...recordForm,prescription:e.target.value})}/></label>
      <label>Notes<input value={recordForm.notes} onChange={e=>setRecordForm({...recordForm,notes:e.target.value})}/></label>
      <button className="btn">Save medical record</button>
     </form></section>
     <section className="admin-panel"><h2>Saved medical records</h2>{records.map(record=><article className="activity-row" key={record._id}><strong>{record.patientName}</strong><p>{record.diagnosis} · Prescription: {record.prescription||"None"} · Notes: {record.notes||"None"}</p><span>{record.createdAt?new Date(record.createdAt).toLocaleDateString():""}</span></article>)}{records.length===0&&<p className="hint">No medical records saved.</p>}</section>
    </>:<section className="admin-panel"><h2>{doctorTab==="all"?"All patient appointments":`${doctorTab[0].toUpperCase()+doctorTab.slice(1)} appointments`}</h2>{appointments.filter(item=>doctorTab==="all"||item.status===doctorTab).map(item=><article className="pending-row" key={item._id}><div><strong>{item.patientName}</strong><p>{item.date} at {item.time} · {item.reason}</p></div><span className="role-badge">{item.status}</span><div className="row-actions"><button className="btn outline" onClick={()=>updateAppointment(item._id,"completed")} disabled={item.status==="completed"}>Complete</button><button className="btn outline" onClick={()=>updateAppointment(item._id,"cancelled")} disabled={item.status==="cancelled"}>Cancel</button></div></article>)}{appointments.filter(item=>doctorTab==="all"||item.status===doctorTab).length===0&&<p className="hint">No appointments in this view.</p>}</section>}
  </>}
  {user.role==="receptionist"&&<>
   <nav className="admin-tabs receptionist-tabs">
    <button className={receptionTab==="overview"?"active":""} onClick={()=>setReceptionTab("overview")}>Overview</button>
    <button className={receptionTab==="staff"?"active":""} onClick={()=>setReceptionTab("staff")}>Staff</button>
    <button className={receptionTab==="directory"?"active":""} onClick={()=>setReceptionTab("directory")}>Directory</button>
    <button className={receptionTab==="appointments"?"active":""} onClick={()=>setReceptionTab("appointments")}>Appointments</button>
    <button className={receptionTab==="billing"?"active":""} onClick={()=>setReceptionTab("billing")}>Billing</button>
    <button className={receptionTab==="expenses"?"active":""} onClick={()=>setReceptionTab("expenses")}>Expenses</button>
   </nav>
   {receptionTab==="overview"&&<section id="reception-overview" className="summary-grid">
    <article><strong>{directory.filter(u=>u.role==="patient").length}</strong><span>Patients</span></article>
    <article><strong>{directory.filter(u=>u.role==="doctor").length}</strong><span>Doctors</span></article>
    <article><strong>{appointments.length}</strong><span>Appointments</span></article>
    <article><strong>₹{expenseTotal}</strong><span>Expenses</span></article>
   </section>}
   {receptionTab==="staff"&&<>
    <section className="admin-panel"><h2>Create doctor account</h2><form onSubmit={createStaff} className="settings-form">
     <label>Name<input value={staffForm.name} onChange={e=>setStaffForm({...staffForm,name:e.target.value})} required/></label>
     <label>Email<input type="email" value={staffForm.email} onChange={e=>setStaffForm({...staffForm,email:e.target.value})} required/></label>
     <label>Mobile<input type="tel" value={staffForm.mobile} onChange={e=>setStaffForm({...staffForm,mobile:e.target.value})}/></label>
     <label>Password<input type="password" value={staffForm.password} onChange={e=>setStaffForm({...staffForm,password:e.target.value})} minLength="8" required/></label>
     <label>Confirm password<input type="password" value={staffForm.confirmPassword} onChange={e=>setStaffForm({...staffForm,confirmPassword:e.target.value})} required/></label>
     <button className="btn">Create staff account</button>
    </form></section>
    <section className="pending-panel"><div className="pending-head"><h2>Pending staff</h2><button className="btn outline small-btn" onClick={loadAdmin}>Refresh</button></div>{pending.map(item=><article className="pending-row" key={item._id}><div><strong>{item.name}</strong><p>{item.email}</p></div><span className="role-badge">{item.role}</span><div className="row-actions">{item.role==="doctor"&&<button className="btn" onClick={()=>approve(item._id)} disabled={busy===item._id}>Approve</button>}<button className="btn decline-btn" onClick={()=>declineUser(item)}>Decline</button></div></article>)}{pending.length===0&&<p className="hint">No pending staff accounts.</p>}</section>
    <section className="admin-panel"><div className="pending-head"><h2>Manage users</h2><input className="search-input" value={search} onChange={e=>searchUsers(e.target.value)} placeholder="Search users"/></div>{users.map(item=><article className="pending-row" key={item._id}><div><strong>{item.name}</strong><p>{item.email}</p></div><span className="role-badge">{item.role} · {item.status}</span><div className="row-actions">{item.status==="pending"&&<>{item.role==="doctor"&&<button className="btn" onClick={()=>approve(item._id)}>Approve</button>}<button className="btn decline-btn" onClick={()=>declineUser(item)}>Decline</button></>}{item.role!=="receptionist"&&<button className="btn outline" onClick={()=>toggleUser(item)}>{item.active?"Deactivate":"Activate"}</button>}</div></article>)}</section>
   </>}
   {receptionTab==="directory"&&<section id="reception-directory" className="admin-panel">
    <h2>Directory</h2>
    <form onSubmit={registerPatient} className="settings-form">
     <label>Patient name<input value={patientRegistration.name} onChange={e=>setPatientRegistration({...patientRegistration,name:e.target.value})} required/></label>
     <label>Email<input type="email" value={patientRegistration.email} onChange={e=>setPatientRegistration({...patientRegistration,email:e.target.value})} required/></label>
     <label>Mobile<input type="tel" value={patientRegistration.mobile} onChange={e=>setPatientRegistration({...patientRegistration,mobile:e.target.value})}/></label>
     <label>Temporary password<input type="password" value={patientRegistration.password} onChange={e=>setPatientRegistration({...patientRegistration,password:e.target.value})} minLength="8" required/></label>
     <label>Confirm password<input type="password" value={patientRegistration.confirmPassword} onChange={e=>setPatientRegistration({...patientRegistration,confirmPassword:e.target.value})} required/></label>
     <button className="btn">Register patient</button>
    </form>
    {directory.map(item=><article className="pending-row" key={item._id}>
     <div><strong>{item.name}</strong><p>{item.email} · {item.mobile||"No mobile"}</p></div>
     <span className="role-badge">{item.role} · {item.status}</span>
     {item.role==="doctor"&&item.status==="pending"&&<div className="row-actions">
      <button className="btn" onClick={()=>approve(item._id)} disabled={busy===item._id}>Approve</button>
      <button className="btn decline-btn" onClick={()=>declineUser(item)} disabled={busy===item._id}>Decline</button>
     </div>}
    </article>)}
   </section>}
   {receptionTab==="appointments"&&<section id="reception-appointments" className="admin-panel">
    <h2>Book appointment</h2>
    <form onSubmit={createAppointment} className="appointment-form">
     <input required value={booking.patientName} onChange={e=>setBooking({...booking,patientName:e.target.value})} placeholder="Patient name"/>
     <input required type="email" value={booking.patientEmail} onChange={e=>setBooking({...booking,patientEmail:e.target.value})} placeholder="Patient email"/>
     <label>Doctor<select value={booking.doctorEmail} onChange={e=>setBooking({...booking,doctorEmail:e.target.value})} required><option value="">Choose doctor</option>{doctors.map(d=><option key={d._id} value={d.email}>{d.name}</option>)}</select></label>
     <input required type="date" min={new Date().toISOString().slice(0,10)} value={booking.date} onChange={e=>setBooking({...booking,date:e.target.value})}/>
     <input required type="time" value={booking.time} onChange={e=>setBooking({...booking,time:e.target.value})}/>
     <input value={booking.reason} onChange={e=>setBooking({...booking,reason:e.target.value})} placeholder="Reason for visit"/>
     <button className="btn" type="submit">Book appointment</button>
    </form>
    <h2>Scheduled appointments</h2>
    {appointments.map(item=><article className="pending-row" key={item._id}><div><strong>{item.patientName}</strong><p>{item.doctorName} · {item.date} {item.time}</p></div><span className="role-badge">{item.status}</span><div className="row-actions"><button className="btn outline" onClick={()=>updateAppointment(item._id,"completed")}>Complete</button><button className="btn outline" onClick={()=>updateAppointment(item._id,"cancelled")}>Cancel</button></div></article>)}
    {appointments.length===0&&<p className="hint">No appointments scheduled.</p>}
   </section>}
   {receptionTab==="billing"&&<section id="reception-billing" className="admin-panel">
     <h2>Create bill</h2>
     <form onSubmit={createBill} className="appointment-form">
      <input required value={billForm.patientName} onChange={e=>setBillForm({...billForm,patientName:e.target.value})} placeholder="Patient name"/>
      <input required type="email" value={billForm.patientEmail} onChange={e=>setBillForm({...billForm,patientEmail:e.target.value})} placeholder="Patient email"/>
      <input required value={billForm.items} onChange={e=>setBillForm({...billForm,items:e.target.value})} placeholder="Services / items"/>
      <input required type="number" min="0" step="0.01" value={billForm.amount} onChange={e=>setBillForm({...billForm,amount:e.target.value})} placeholder="Amount"/>
      <button className="btn" type="submit">Create bill</button>
     </form>
     <h2>Bills</h2>
     {bills.length===0?<p className="hint">No bills.</p>:bills.map(bill=><article className="pending-row" key={bill._id}>
      <div><strong>{bill.patientName}</strong><p>{bill.items} · ₹{bill.amount} · {bill.patientEmail}</p></div>
      <span className="role-badge">{bill.status}</span>
      <div className="row-actions">
       {bill.status==="pending"&&<button className="btn" onClick={()=>updateBill(bill._id,"paid")}>Mark paid</button>}
       {bill.status==="pending"&&<button className="btn outline" onClick={()=>updateBill(bill._id,"cancelled")}>Cancel</button>}
       <button className="btn decline-btn" onClick={()=>deleteBill(bill)}>Delete</button>
      </div>
     </article>)}
    </section>}
   {receptionTab==="expenses"&&<section id="reception-expenses" className="admin-panel">
    <h2>Add expense</h2>
    <form onSubmit={createExpense} className="appointment-form">
     <input required value={expenseForm.category} onChange={e=>setExpenseForm({...expenseForm,category:e.target.value})} placeholder="Category"/>
     <input value={expenseForm.description} onChange={e=>setExpenseForm({...expenseForm,description:e.target.value})} placeholder="Description"/>
     <input required type="number" min="0" step=".01" value={expenseForm.amount} onChange={e=>setExpenseForm({...expenseForm,amount:e.target.value})} placeholder="Amount"/>
     <button className="btn">Add expense</button>
    </form>
    <h2>Expenses</h2>
    {expenses.map(item=><article className="pending-row" key={item._id}><div><strong>{item.category}</strong><p>{item.description||"No description"} · {item.paidBy}</p></div><strong>₹{item.amount}</strong></article>)}
   </section>}
  </>}
  <p className="hint">Signed in as {user.email}. Access is restricted to {user.role}.</p>
 </main>;
}
