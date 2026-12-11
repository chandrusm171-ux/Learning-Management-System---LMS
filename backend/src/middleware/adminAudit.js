import AuditEvent from '../models/AuditEvent.model.js';
// Metadata only; never store request bodies, authorization headers or secrets.
export function adminAudit(req,res,next){if(['POST','PATCH','DELETE','PUT'].includes(req.method)){res.once('finish',()=>{if(res.statusCode>=200&&res.statusCode<300){const route=req.route?.path;if(typeof route==='string')AuditEvent.create({actor:req.user._id,action:`${req.method} ${req.baseUrl}${route}`,target:req.params?.id||req.params?.reportId||'',outcome:res.statusCode}).catch(()=>console.error('Admin audit write failed'));}});}next();}
