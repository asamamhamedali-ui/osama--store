const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(v => v.trim()).filter(Boolean);
  const headers = { "access-control-allow-methods": "GET,POST,DELETE,OPTIONS", "access-control-allow-headers": "Authorization,Content-Type", "access-control-max-age": "86400", "vary": "Origin" };
  if (allowed.includes("*") || allowed.includes(origin)) headers["access-control-allow-origin"] = origin;
  return headers;
}
function json(data, status, cors) { return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...cors } }); }
function safeName(name) { const cleaned = String(name || "file").normalize("NFKC").replace(/[\\/\r\n\0]/g, "_").replace(/[<>:"|?*]/g, "_").trim().slice(0, 180); return cleaned || "file"; }
async function equalSecret(a, b) { if (!a || !b) return false; const enc = new TextEncoder(), x = enc.encode(a), y = enc.encode(b); let diff = x.length ^ y.length; for (let i=0;i<Math.max(x.length,y.length);i++) diff |= (x[i]||0) ^ (y[i]||0); return diff === 0; }
async function authorized(request, env) { const configured=env.ADMIN_TOKEN||""; if(configured.length<32)return false; const header=request.headers.get("Authorization")||""; return header.startsWith("Bearer ") && equalSecret(header.slice(7),configured); }
function safeKey(raw) { try { const key=decodeURIComponent(raw); return key.startsWith("uploads/")&&!key.includes("..")&&!key.includes("\\")&&key.length<=500?key:""; } catch { return ""; } }
function prettyMB(bytes) { return Math.round(bytes/(1024*1024)); }
export default {
 async fetch(request,env) {
  const url=new URL(request.url), cors=corsHeaders(request,env);
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
  if(!url.pathname.startsWith("/api/"))return json({error:"Not found"},404,cors);
  if(!env.FILES_BUCKET)return json({error:"Storage is not configured"},503,cors);
  const isPublicDownload=url.pathname.startsWith("/api/download/")&&request.method==="GET";
  if(!isPublicDownload && !(await authorized(request,env)))return json({error:"بيانات الدخول غير صحيحة أو لم يتم ضبط رمز المالك."},401,cors);
  if(url.pathname==="/api/files"&&request.method==="GET") {
   const listed=await env.FILES_BUCKET.list({prefix:"uploads/",limit:1000});
   const files=listed.objects.map(object=>({key:object.key,name:object.customMetadata?.originalName||object.key.split("/").pop(),size:object.size,uploaded:object.uploaded,contentType:object.customMetadata?.detectedContentType||"application/octet-stream",url:`${url.origin}/api/download/${encodeURIComponent(object.key)}`}));
   return json({files,truncated:listed.truncated},200,cors);
  }
  if(url.pathname==="/api/upload"&&request.method==="POST") {
   const declared=Number(request.headers.get("Content-Length")||0),maxBytes=Math.max(1,Number(env.MAX_FILE_SIZE_MB||100))*1024*1024;
   if(declared>maxBytes+1024*1024)return json({error:"حجم الطلب أكبر من الحد المسموح."},413,cors);
   let form;try{form=await request.formData();}catch{return json({error:"تعذر قراءة الملف المرفوع."},400,cors);}
   const file=form.get("file");if(!file||typeof file.arrayBuffer!=="function")return json({error:"لم يتم اختيار ملف صالح."},400,cors);
   if(file.size<1)return json({error:"الملف فارغ."},400,cors);if(file.size>maxBytes)return json({error:`الحد الأقصى ${prettyMB(maxBytes)} ميجابايت للملف الواحد.`},413,cors);
   const originalName=safeName(file.name),extension=originalName.includes(".")?originalName.split(".").pop().toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,12):"bin",key=`uploads/${crypto.randomUUID()}.${extension||"bin"}`,contentType=file.type||"application/octet-stream";
   await env.FILES_BUCKET.put(key,file.stream(),{httpMetadata:{contentType:"application/octet-stream",cacheControl:"private, max-age=0, no-store"},customMetadata:{originalName,detectedContentType:contentType,uploadedAt:new Date().toISOString()}});
   return json({ok:true,file:{key,name:originalName,size:file.size,contentType,url:`${url.origin}/api/download/${encodeURIComponent(key)}`}},201,cors);
  }
  if(url.pathname.startsWith("/api/files/")&&request.method==="DELETE") {
   const key=safeKey(url.pathname.slice("/api/files/".length));if(!key)return json({error:"معرّف الملف غير صالح."},400,cors);await env.FILES_BUCKET.delete(key);return json({ok:true},200,cors);
  }
  if(url.pathname.startsWith("/api/download/")&&request.method==="GET") {
   const key=safeKey(url.pathname.slice("/api/download/".length));if(!key)return json({error:"معرّف الملف غير صالح."},400,cors);const object=await env.FILES_BUCKET.get(key);if(!object)return json({error:"الملف غير موجود."},404,cors);
   const name=safeName(object.customMetadata?.originalName||"download"),headers=new Headers(cors);headers.set("content-type","application/octet-stream");headers.set("content-disposition",`attachment; filename="download"; filename*=UTF-8''${encodeURIComponent(name)}`);headers.set("x-content-type-options","nosniff");headers.set("cache-control","private, no-store");headers.set("content-length",String(object.size));return new Response(object.body,{headers});
  }
  return json({error:"Not found"},404,cors);
 }
};
