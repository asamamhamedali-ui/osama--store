(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const state = { api: "", token: "", files: [] };
  const prettySize = bytes => { if (!Number.isFinite(bytes)) return "—"; const units = ["B","KB","MB","GB"]; let n=bytes,i=0; while(n>=1024&&i<units.length-1){n/=1024;i++;} return `${n.toFixed(i?1:0)} ${units[i]}`; };
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const message = (id, text, error=false) => { const el=$(id); el.textContent=text; el.classList.toggle("is-error",error); };
  const endpoint = path => `${state.api.replace(/\/+$/,'')}${path}`;
  async function request(path, options={}) {
    const headers = new Headers(options.headers || {}); headers.set("Authorization", `Bearer ${state.token}`);
    const response = await fetch(endpoint(path), {...options, headers});
    const body = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(body.error || `فشل الطلب (${response.status})`);
    return body;
  }
  function iconFor(type="") { if(type.startsWith("image/"))return "▧"; if(type.startsWith("video/"))return "▶"; if(type.startsWith("audio/"))return "♫"; if(type.includes("pdf"))return "PDF"; if(type.includes("zip")||type.includes("compressed"))return "ZIP"; if(type.includes("text")||type.includes("document"))return "文"; if(type.includes("android")||type.includes("apk"))return "APK"; return "▤"; }
  function renderFiles() {
    const q=$("fileSearch").value.trim().toLowerCase(); const files=state.files.filter(f=>String(f.name||"").toLowerCase().includes(q));
    $("fileStats").textContent=`${state.files.length} ملف محفوظ • إجمالي ${prettySize(state.files.reduce((sum,f)=>sum+(f.size||0),0))}`;
    $("fileGrid").innerHTML=files.length?files.map(f=>`<article class="file-card"><div class="file-card-top"><span class="file-icon">${iconFor(f.contentType)}</span><div><div class="file-name">${escapeHTML(f.name)}</div><div class="file-meta">${prettySize(f.size)} • ${escapeHTML(f.contentType||"نوع غير معروف")}</div></div></div><div class="file-actions"><a href="${escapeHTML(f.url)}" target="_blank" rel="noopener noreferrer">تنزيل</a><button type="button" data-copy="${escapeHTML(f.url)}">نسخ الرابط</button><button type="button" class="delete-file" data-delete="${escapeHTML(f.key)}">حذف</button></div></article>`).join(""):'<div class="empty-state">لا توجد ملفات مطابقة. ارفع ملفاً جديداً أو غيّر البحث.</div>';
  }
  async function loadFiles() { const data=await request("/api/files"); state.files=Array.isArray(data.files)?data.files:[]; renderFiles(); }
  async function connect() {
    const api=$("apiUrl").value.trim().replace(/\/+$/,''); const token=$("ownerToken").value.trim();
    if(!/^https:\/\//i.test(api)||!token){message("loginMessage","أدخل عنوان Worker يبدأ بـ https:// ورمز المالك.",true);return;}
    state.api=api;state.token=token;message("loginMessage","جارٍ التحقق من صلاحية الدخول…");
    try { await loadFiles(); $("workspace").hidden=false;$("loginPanel").hidden=true;$("setupNotice").hidden=true; }
    catch(error){state.token="";message("loginMessage",error.message,true);}
  }
  async function uploadFiles(fileList) {
    for(const file of Array.from(fileList||[])){
      const row=document.createElement("div");row.className="queue-item";row.innerHTML=`<span>${escapeHTML(file.name)} • ${prettySize(file.size)}</span><span class="queue-status">جارٍ الرفع…</span>`;$("uploadQueue").prepend(row);
      try { const form=new FormData();form.append("file",file,file.name);const result=await request("/api/upload",{method:"POST",body:form});row.querySelector(".queue-status").textContent="تم الرفع ✓";row.querySelector(".queue-status").style.color="#8ce1c2";await loadFiles(); }
      catch(error){row.querySelector(".queue-status").textContent=error.message;row.querySelector(".queue-status").style.color="#ff9caa";}
    }
    $("fileInput").value="";
  }
  $("connectBtn").addEventListener("click",connect);
  $("fileInput").addEventListener("change",e=>uploadFiles(e.target.files));
  $("refreshBtn").addEventListener("click",()=>loadFiles().catch(e=>alert(e.message)));
  $("fileSearch").addEventListener("input",renderFiles);
  $("logoutBtn").addEventListener("click",()=>{state.token="";state.files=[];$("ownerToken").value="";$("workspace").hidden=true;$("loginPanel").hidden=false;$("setupNotice").hidden=false;});
  $("fileGrid").addEventListener("click",async e=>{const copy=e.target.closest("[data-copy]");const del=e.target.closest("[data-delete]");if(copy){try{await navigator.clipboard.writeText(copy.dataset.copy);copy.textContent="تم النسخ ✓";}catch{prompt("انسخ الرابط:",copy.dataset.copy);}}if(del&&confirm("هل تريد حذف هذا الملف نهائياً؟")){try{await request(`/api/files/${encodeURIComponent(del.dataset.delete)}`,{method:"DELETE"});await loadFiles();}catch(error){alert(error.message);}}});
  const zone=$("dropZone");["dragenter","dragover"].forEach(name=>zone.addEventListener(name,e=>{e.preventDefault();zone.classList.add("is-dragging");}));["dragleave","drop"].forEach(name=>zone.addEventListener(name,e=>{e.preventDefault();zone.classList.remove("is-dragging");}));zone.addEventListener("drop",e=>uploadFiles(e.dataTransfer.files));
})();