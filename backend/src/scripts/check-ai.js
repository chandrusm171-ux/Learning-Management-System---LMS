import 'dotenv/config';
import { aiEnabled, aiProviderName, generateAI } from '../services/ai.js';
try {
  if (!aiEnabled()) throw new Error('Set AI_ENABLED=true and AI_PROVIDER=groq with GROQ_API_KEY (gsk_) and GROQ_MODEL, or AI_PROVIDER=xai with XAI_API_KEY (xai-) and XAI_MODEL in backend/.env.');
  console.log(`Sending a small synthetic ${aiProviderName()} test request (may incur API charges; no learner data).`);
  const answer=await generateAI({mode:'tutor',course:'Connectivity test',question:'What is 2 + 2?',minutes:10,context:[{id:'test',title:'Addition',excerpt:'Two plus two equals four.',completed:false}]});
  console.log(`${aiProviderName()} responded:`, answer);
} catch (err) { console.error(err.message); process.exitCode=1; }
