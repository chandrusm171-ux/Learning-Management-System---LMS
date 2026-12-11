import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { once } from 'node:events';
test('HTTP smoke and unauthenticated access checks',async()=>{
 const server=app.listen(0,'127.0.0.1'); await once(server,'listening');
 const base=`http://127.0.0.1:${server.address().port}`;
 try {
 assert.equal((await fetch(base+'/api/health')).status,200);
 for(const [method,path] of [['GET','/api/v1/admin/stats'],['GET','/api/v1/lessons/section/123'],['PATCH','/api/v1/lessons/123'],['DELETE','/api/v1/courses/sections/123'],['POST','/api/v1/upload/image'],['GET','/api/v1/certificates/my'],['POST','/api/v1/certificates/123'],['PATCH','/api/v1/auth/me'],['GET','/api/v1/notifications'],['GET','/api/v1/assessments/courses/123'],['POST','/api/v1/assessments/courses/123/quizzes'],['POST','/api/v1/assessments/quizzes/123/start'],['POST','/api/v1/assessments/attempts/123/submit'],['GET','/api/v1/assessments/quizzes/123/results'],['POST','/api/v1/assessments/assignments/123/submit'],['PATCH','/api/v1/assessments/submissions/123/grade'],['GET','/api/v1/learning-dashboard/student'],['GET','/api/v1/learning-dashboard/instructor'],['GET','/api/v1/learning-dashboard/admin']]) assert.equal((await fetch(base+path,{method})).status,401,path);
 const invalid=await fetch(base+'/api/v1/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'invalid'})}); assert.equal(invalid.status,400);
 } finally {server.close();}
});
