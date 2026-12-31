(()=>{
"use strict";
const root=document.getElementById("athenaTasksPanel");
if(!root||!window.supabase)return;
const client=window.supabase.createClient("https://eejtrqhdphcpasfzflmt.supabase.co","sb_publishable_w8juL6PP26pUa_3uhAnfpQ_R7g6B5EA");
const $=id=>document.getElementById(id);
const status=$("athenaTaskStatus"), list=$("athenaTaskList"), runs=$("athenaTaskRuns");
const form=$("athenaTaskForm"), title=$("athenaTaskTitle"), instruction=$("athenaTaskInstruction"), due=$("athenaTaskDue"), cadence=$("athenaTaskCadence");
let busy=false;
function say(s){status.textContent=s;}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function dateLabel(s){try{return new Date(s).toLocaleString("fa-IR",{dateStyle:"medium",timeStyle:"short"});}catch{return s||"—";}}
async function user(){const {data,error}=await client.auth.getUser();if(error)throw error;if(!data.user)throw new Error("ابتدا وارد حساب آتنا شو.");return data.user;}
async function load(){
 try{
  const u=await user();
  const {data:tasks,error}=await client.from("athena_agent_tasks").select("id,title,instruction,task_type,schedule_type,next_run_at,status,run_count,last_run_at").eq("owner_id",u.id).order("created_at",{ascending:false}).limit(30);
  if(error)throw error;
  list.innerHTML=(tasks||[]).length?(tasks||[]).map(t=>'<article style="padding:10px;margin:8px 0;border:1px solid #28543b;border-radius:10px"><b>'+esc(t.title)+'</b><div style="font-size:12px;opacity:.8;margin:5px 0">وضعیت: '+esc(t.status)+' | اجرا: '+esc(t.run_count)+' | نوبت بعد: '+dateLabel(t.next_run_at)+'</div><div style="font-size:13px">'+esc(t.instruction)+'</div><button type="button" data-task="'+esc(t.id)+'" data-status="'+esc(t.status)+'" style="margin-top:8px">'+(t.status==="active"?"توقف وظیفه":"فعال‌سازی")+'</button></article>').join(""):"هنوز وظیفه‌ای ثبت نشده است.";
  const ids=(tasks||[]).map(t=>t.id);
  if(!ids.length){runs.textContent="هنوز گزارشی برای نمایش وجود ندارد.";return;}
  const {data:rr,error:re}=await client.from("athena_agent_task_runs").select("task_id,status,summary,error_code,created_at,completed_at").in("task_id",ids).order("created_at",{ascending:false}).limit(20);
  if(re)throw re;
  runs.innerHTML=(rr||[]).length?(rr||[]).map(r=>'<article style="padding:9px;margin:7px 0;background:rgba(20,70,40,.18);border-radius:8px"><b>'+esc(r.status)+'</b> <small>'+dateLabel(r.created_at)+'</small><div>'+esc(r.summary||r.error_code||"در انتظار نتیجه")+'</div></article>').join(""):"گزارش اجرا هنوز ثبت نشده است.";
 }catch(e){say("دریافت وظایف ناموفق بود: "+(e.message||"خطای نامشخص"));}
}
form.addEventListener("submit",async e=>{
 e.preventDefault();if(busy)return;
 if(title.value.trim().length<3||instruction.value.trim().length<8){say("عنوان و شرح مأموریت را کامل‌تر بنویس.");return;}
 if(!due.value){say("زمان اجرای نخست را مشخص کن.");return;}
 const when=new Date(due.value);
 if(Number.isNaN(when.getTime())||when.getTime()<Date.now()-60000){say("زمان اجرا باید در آینده باشد.");return;}
 busy=true;form.querySelector("button[type=submit]").disabled=true;
 try{
  const u=await user();
  const repeat=cadence.value==="hourly";
  const {error}=await client.from("athena_agent_tasks").insert({owner_id:u.id,title:title.value.trim(),instruction:instruction.value.trim(),task_type:"project_followup",schedule_type:repeat?"interval":"one_time",schedule_spec:repeat?{interval_minutes:60}:{},timezone:(Intl.DateTimeFormat().resolvedOptions().timeZone||"Asia/Tehran"),next_run_at:when.toISOString(),status:"active",autonomy_level:"suggest_only",allowed_actions:[],approval_required:true});
  if(error)throw error;
  say("وظیفه ثبت شد. زمان‌بند آتنا حداکثر طی پنج دقیقه آن را بررسی می‌کند.");
  title.value="";instruction.value="";await load();
 }catch(e){say("ثبت وظیفه ناموفق بود: "+(e.message||"خطای نامشخص"));}
 finally{busy=false;form.querySelector("button[type=submit]").disabled=false;}
});
list.addEventListener("click",async e=>{
 const b=e.target.closest("button[data-task]");if(!b)return;
 try{const u=await user();const next=b.dataset.status==="active"?"paused":"active";const {error}=await client.from("athena_agent_tasks").update({status:next}).eq("id",b.dataset.task).eq("owner_id",u.id);if(error)throw error;await load();say(next==="paused"?"وظیفه متوقف شد.":"وظیفه دوباره فعال شد.");}catch(err){say("تغییر وضعیت ناموفق بود: "+err.message);}
});
$("athenaTaskRefresh").addEventListener("click",load);
const d=new Date(Date.now()+10*60*1000);d.setMinutes(Math.ceil(d.getMinutes()/5)*5,0,0);
due.value=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
client.auth.onAuthStateChange(()=>{load();});
load();
})();